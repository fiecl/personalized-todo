package com.personalizedtodo.auth;

import java.util.function.Supplier;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.personalizedtodo.common.HttpException;

/** Who is making the current request. The JWT subject is the user's id. */
public final class CurrentUser {

    /** Lets code that runs outside a request (registration set-up) act as a given user. */
    private static final ThreadLocal<Long> OVERRIDE = new ThreadLocal<>();

    private CurrentUser() {
    }

    public static Long idOrNull() {
        Long override = OVERRIDE.get();
        if (override != null) {
            return override;
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }
        try {
            return Long.valueOf(auth.getName());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static long id() {
        Long id = idOrNull();
        if (id == null) {
            throw new HttpException(HttpStatus.UNAUTHORIZED, "Not signed in");
        }
        return id;
    }

    public static <T> T runAs(long userId, Supplier<T> action) {
        Long previous = OVERRIDE.get();
        OVERRIDE.set(userId);
        try {
            return action.get();
        } finally {
            if (previous == null) {
                OVERRIDE.remove();
            } else {
                OVERRIDE.set(previous);
            }
        }
    }
}
