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

        // Validate the patient's full name
        if (request.fullName() == null ||
                request.fullName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full name is required"
            );
        }

        // Normalize the email address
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

        // Reject weak or missing passwords
        if (request.password() == null ||
                request.password().length() < 8 ||
                request.password().length() > 128) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain 8 to 128 characters"
            );
        }

        // Prevent duplicate accounts
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        // Create the user with the patient role
        User user = new User();

        user.fullName = request.fullName().trim();
        user.email = email;
        user.phone = request.phone();
        user.passwordHash =
                encoder.encode(request.password());
        user.role = User.Role.PATIENT;

        users.save(user);

        // Create the associated patient profile
        Patient patient = new Patient();
        patient.user = user;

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

        // Find the account by email or staff ID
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

        // Verify the stored BCrypt password
        if (user.passwordHash == null ||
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

        // Generate the authentication token
        String token = jwtService.generateToken(user);

        return new AuthResponse(
                token,
                user.id,
                user.fullName,
                user.role.name()
        );
    }
}
