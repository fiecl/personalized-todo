package com.personalizedtodo.auth;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import com.personalizedtodo.auth.AuthDtos.AuthResponse;
import com.personalizedtodo.auth.AuthDtos.LoginRequest;
import com.personalizedtodo.auth.AuthDtos.RegisterRequest;
import com.personalizedtodo.auth.AuthDtos.UserView;
import com.personalizedtodo.category.CategoryService;
import com.personalizedtodo.common.HttpException;
import com.personalizedtodo.profile.ProfileService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    /** Tables whose pre-accounts rows are handed to the first user who registers. */
    private static final String[] OWNED_TABLES = {
            "category", "todo", "daily", "daily_completion", "habit", "habit_log",
            "health_log", "meal", "workout", "unlocked_achievement"
    };

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final ProfileService profiles;
    private final CategoryService categories;
    private final TransactionTemplate tx;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    @Value("${app.registration.enabled:true}")
    private boolean registrationEnabled;

    public AuthResponse register(RegisterRequest request) {
        if (!registrationEnabled) {
            throw new HttpException(HttpStatus.FORBIDDEN, "Registration is disabled on this server");
        }
        String email = normalize(request.email());
        if (users.existsByEmail(email)) {
            throw new HttpException(HttpStatus.CONFLICT, "An account with that email already exists");
        }

        AppUser user = new AppUser();
        user.setEmail(email);
        user.setDisplayName(request.displayName().trim());
        user.setPasswordHash(encoder.encode(request.password()));
        user.setCreatedAt(LocalDateTime.now(clock));
        users.saveAndFlush(user);

        // Set up the new account as that user so tenant-scoped rows get the right owner.
        CurrentUser.runAs(user.getId(), () -> tx.execute(status -> {
            if (users.count() == 1) {
                adoptExistingData(user.getId());
            }
            profiles.createFor(user.getId(), user.getDisplayName());
            categories.seedDefaultsIfEmpty();
            return null;
        }));
        return respond(user);
    }

    public AuthResponse login(LoginRequest request) {
        AppUser user = users.findByEmail(normalize(request.email()))
                .filter(u -> encoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new HttpException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        return respond(user);
    }

    public UserView me() {
        AppUser user = users.findById(CurrentUser.id())
                .orElseThrow(() -> new HttpException(HttpStatus.UNAUTHORIZED, "Account no longer exists"));
        return view(user);
    }

    // ---- internals ---------------------------------------------------------

    /** Data created before accounts existed (user_id is null) belongs to whoever registers first. */
    private void adoptExistingData(long userId) {
        for (String table : OWNED_TABLES) {
            jdbc.update("UPDATE " + table + " SET user_id = ? WHERE user_id IS NULL", userId);
        }
    }

    private AuthResponse respond(AppUser user) {
        JwtService.Issued issued = jwt.issue(user);
        return new AuthResponse(issued.token(), issued.expiresAt(), view(user));
    }

    private static UserView view(AppUser u) {
        return new UserView(u.getId(), u.getEmail(), u.getDisplayName());
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
