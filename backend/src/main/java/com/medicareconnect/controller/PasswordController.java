package com.medicareconnect.controller;

import com.medicareconnect.entity.User;
import com.medicareconnect.repository.UserRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
public class PasswordController {

    private final UserRepository users;
    private final PasswordEncoder passwords;

    public PasswordController(
            UserRepository users,
            PasswordEncoder passwords
    ) {
        this.users = users;
        this.passwords = passwords;
    }

    public record ChangePassword(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8) String newPassword
    ) {}

    // Change the authenticated user's password
    @PostMapping({
            "/api/auth/change-password",
            "/api/staff/change-password"
    })
    @Transactional
    public Map<String, String> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePassword request
    ) {
        User user = users.findById(
                Long.valueOf(jwt.getSubject())
        ).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED
                )
        );

        if (!passwords.matches(
                request.currentPassword(),
                user.passwordHash
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is incorrect"
            );
        }

        if (passwords.matches(
                request.newPassword(),
                user.passwordHash
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different"
            );
        }

        user.passwordHash = passwords.encode(
                request.newPassword()
        );

        users.save(user);

        return Map.of(
                "message",
                "Password changed successfully"
        );
    }
}
