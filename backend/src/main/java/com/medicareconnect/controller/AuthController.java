// For patient/staff registration and login, user account creation, password hashing, JWT token generation, and authentication response handling.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository users;
    private final PatientRepository patients;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;

    public AuthController(
            UserRepository users,
            PatientRepository patients,
            PasswordEncoder encoder,
            JwtEncoder jwtEncoder) {

        this.users = users;
        this.patients = patients;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
    }

    public record Register(
            @NotBlank String fullName,
            @Email @NotBlank String email,
            @NotBlank String phone,
            @NotBlank @Size(min = 8) String password
    ) {}

    public record Login(
            @NotBlank String identifier,
            @NotBlank String password
    ) {}

    public record AuthResponse(
            String token,
            Long userId,
            String fullName,
            String role
    ) {}

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> register(
            @Valid @RequestBody Register request) {

        String email = request.email().trim().toLowerCase();

        if (users.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "error", "Email already registered"
                    ));
        }

        User user = new User();
        user.fullName = request.fullName();
        user.email = email;
        user.phone = request.phone();
        user.passwordHash = encoder.encode(request.password());
        user.role = User.Role.PATIENT;

        users.save(user);

        Patient patient = new Patient();
        patient.user = user;
        patients.save(patient);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", user.id,
                        "message", "Registered successfully"
                ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody Login request) {

        String identifier = request.identifier().trim();

        User user = users.findByEmailIgnoreCase(identifier)
                .or(() -> users.findByStaffIdIgnoreCase(identifier))
                .orElse(null);

        if (user == null ||
                !encoder.matches(
                        request.password(),
                        user.passwordHash
                )) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "error", "Invalid credentials"
                    ));
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("medicare-connect")
                .subject(user.id.toString())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .claim("roles", List.of(user.role.name()))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        String token = jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();

        return ResponseEntity.ok(
                new AuthResponse(
                        token,
                        user.id,
                        user.fullName,
                        user.role.name()
                )
        );
    }
}
