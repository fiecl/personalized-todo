package com.personalizedtodo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.personalizedtodo.auth.AuthDtos.AuthResponse;
import com.personalizedtodo.auth.AuthDtos.LoginRequest;
import com.personalizedtodo.auth.AuthDtos.RegisterRequest;
import com.personalizedtodo.auth.AuthDtos.UserView;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "Auth", description = "Create an account, sign in, and see who you are")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService service;

    @Operation(summary = "Create an account",
            description = "Returns a JWT. Paste it into Swagger's Authorize button to call the other endpoints. "
                    + "The first account on a fresh install also inherits any data created before accounts existed.")
    @SecurityRequirements
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return service.register(request);
    }

    @Operation(summary = "Sign in", description = "Returns a JWT valid for JWT_EXPIRATION_HOURS (default 168 = 7 days).")
    @SecurityRequirements
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return service.login(request);
    }

    @Operation(summary = "Who am I", description = "Returns the account the bearer token belongs to.")
    @GetMapping("/me")
    public UserView me() {
        return service.me();
    }
}
