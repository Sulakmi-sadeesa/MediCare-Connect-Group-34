package com.medicareconnect.controller;

import com.medicareconnect.service.EmailPasswordResetService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class ForgotPasswordController {

    private final EmailPasswordResetService service;

    public ForgotPasswordController(
            EmailPasswordResetService service
    ) {
        this.service = service;
    }

    public record Request(

            @NotBlank
            @Email
            @Size(max = 254)
            String email

    ) {}

    public record Verify(

            @NotBlank
            @Email
            @Size(max = 254)
            String email,

            @NotBlank
            @Pattern(regexp = "[0-9]{6}")
            String otp

    ) {}

    public record Reset(

            @NotBlank
            @Email
            @Size(max = 254)
            String email,

            @NotBlank
            @Pattern(regexp = "[A-Za-z0-9_-]{43}")
            String resetToken,

            @NotBlank
            @Size(min = 8, max = 72)
            String newPassword

    ) {}

    // Send OTP
    @PostMapping("/forgot-password")
    public Map<String, Object> request(
            @Valid @RequestBody Request request
    ) {

        service.request(request.email());

        return Map.of(
                "message",
                "If registered, check your email for a verification code.",
                "expiresInSeconds", 300,
                "resendInSeconds", 60
        );
    }

    // Verify OTP
    @PostMapping("/verify-reset-otp")
    public Map<String, Object> verify(
            @Valid @RequestBody Verify request
    ) {

        String token = service.verify(
                request.email(),
                request.otp()
        );

        return Map.of(
                "resetToken", token,
                "expiresInSeconds", 300
        );
    }

    // Reset password
    @PostMapping("/reset-password")
    public Map<String, String> reset(
            @Valid @RequestBody Reset request
    ) {

        service.reset(
                request.email(),
                request.resetToken(),
                request.newPassword()
        );

        return Map.of(
                "message",
                "Your password has been reset successfully!"
        );
    }
}