package com.medicareconnect.service;

import com.medicareconnect.dto.AuthResponse;
import com.medicareconnect.dto.LoginRequest;
import com.medicareconnect.dto.RegisterRequest;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.User;

import com.medicareconnect.repository.PatientRepository;
import com.medicareconnect.repository.UserRepository;

import com.medicareconnect.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
public class AuthService {

    private final UserRepository users;
    private final PatientRepository patients;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository users,
            PatientRepository patients,
            PasswordEncoder encoder,
            JwtService jwtService) {

        this.users = users;
        this.patients = patients;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    // Register a new patient account
    @Transactional
    public Long register(RegisterRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Registration details are required"
            );
        }

        if (request.fullName() == null ||
                request.fullName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full name is required"
            );
        }

        if (request.email() == null ||
                request.email().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email address is required"
            );
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (!email.matches(
                "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid email address"
            );
        }

        if (request.password() == null ||
                request.password().length() < 8 ||
                request.password().getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters "
                    + "and at most 72 UTF-8 bytes"
            );
        }

        if (users.existsByEmailIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        // Save patient registration details
        User user = new User();

        user.fullName = request.fullName().trim();

        user.email = email;

        user.phone = request.phone() == null
                ? null
                : request.phone().trim();

        user.passwordHash =
                encoder.encode(request.password());

        user.role = User.Role.PATIENT;

        user.enabled = true;

        users.save(user);

        // Create the associated patient profile
        Patient patient = new Patient();

        patient.user = user;

        patient.patientId =
                "PID-" + String.format("%04d", user.id);

        patients.save(patient);

        return user.id;
    }

    // Authenticate a patient or staff member
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {

        if (request == null ||
                request.identifier() == null ||
                request.identifier().isBlank() ||
                request.password() == null ||
                request.password().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid credentials"
            );
        }

        String identifier =
                request.identifier().trim();

        User user = users
                .findByEmailIgnoreCase(identifier)
                .or(() -> users
                        .findByStaffIdIgnoreCase(identifier))
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Invalid credentials"
                        )
                );

        if (Boolean.FALSE.equals(user.enabled) ||
                user.passwordHash == null ||
                !encoder.matches(
                        request.password(),
                        user.passwordHash)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid credentials"
            );
        }

        if (user.id == null || user.role == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Account is not configured correctly"
            );
        }

        String token = jwtService.generateToken(user);

        return new AuthResponse(
                token,
                user.id,
                user.fullName,
                user.role.name()
        );
    }
}