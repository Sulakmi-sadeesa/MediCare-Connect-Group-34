// Contains patient registration, BCrypt password hashing, and JWT login logic.
// The JWT token expires after one hour.package com.medicareconnect.service.

import com.medicareconnect.dto.*;
import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository users;
    private final PatientRepository patients;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;

    public AuthService(
            UserRepository users,
            PatientRepository patients,
            PasswordEncoder encoder,
            JwtEncoder jwtEncoder) {

        this.users = users;
        this.patients = patients;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
    }

    // Register a new patient
    @Transactional
    public Long register(RegisterRequest request) {

        String email = request.email().trim().toLowerCase();

        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.phone = request.phone();
        user.passwordHash = encoder.encode(request.password());
        user.role = User.Role.PATIENT;

        users.save(user);

        Patient patient = new Patient();
        patient.user = user;

        patients.save(patient);

        return user.id;
    }

    // Login patient or staff
    public AuthResponse login(LoginRequest request) {

        String identifier = request.identifier().trim();

        User user = users.findByEmailIgnoreCase(identifier)
                .or(() -> users.findByStaffIdIgnoreCase(identifier))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid credentials"
                ));

        if (!encoder.matches(
                request.password(),
                user.passwordHash)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid credentials"
            );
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

        return new AuthResponse(
                token,
                user.id,
                user.fullName,
                user.role.name()
        );
    }
}
