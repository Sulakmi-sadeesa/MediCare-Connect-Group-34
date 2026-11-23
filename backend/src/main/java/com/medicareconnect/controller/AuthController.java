// For patient/staff registration and login, user account creation, password hashing, JWT token generation, and authentication response handling.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.beans.factory.annotation.Value;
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
    private final StaffRepository staff;
    private final PatientQrRepository qrCodes;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;
    private final AuditLogService auditLogService;

    @Value("${app.jwt.expiration-ms:3600000}")
    private long jwtExpirationMs;

    public AuthController(
            UserRepository users,
            PatientRepository patients,
            StaffRepository staff,
            PatientQrRepository qrCodes,
            PasswordEncoder encoder,
            JwtEncoder jwtEncoder,
            AuditLogService auditLogService
    ) {
        this.users = users;
        this.patients = patients;
        this.staff = staff;
        this.qrCodes = qrCodes;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.auditLogService = auditLogService;
    }

    public record Register(
            @NotBlank String fullName,
            @Email @NotBlank String email,
            @NotBlank String phone,
            @NotBlank @Size(min = 6) String password
    ) {}

    public record Login(
            @JsonAlias("staffId") @NotBlank String identifier,
            @NotBlank String password
    ) {}

    public record AuthResponse(
            String token,
            Long userId,
            String fullName,
            String role,
            String patientId,
            String staffId
    ) {}

    // Public patient registration
    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> register(
            @Valid @RequestBody Register request
    ) {
        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "error",
                            "Email already registered"
                    ));
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.phone = request.phone().trim();
        user.passwordHash = encoder.encode(request.password());
        user.role = User.Role.PATIENT;

        users.save(user);

        Patient patient = new Patient();
        patient.user = user;
        patient.patientId = "PID-" + String.format("%04d", user.id);
        patients.save(patient);

        // Auto-generate QR code record for the patient
        PatientQr qr = new PatientQr();
        qr.patient = patient;
        qr.qrToken = UUID.randomUUID().toString();
        qrCodes.save(qr);

        auditLogService.logWithStatus("REGISTER", "AUTH", user.id, "Public registration for " + email, "SUCCESS");

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", user.id,
                        "patientId", patient.patientId,
                        "message", "Registered successfully"
                ));
    }

    // Patient and staff login (supports email, staffId, or patientId)
    @PostMapping({"/login", "/staff/login"})
    @Transactional
    public ResponseEntity<?> login(
            @Valid @RequestBody Login request
    ) {
        String identifier = request.identifier().trim();

        // 1. Search by email
        // 2. Search by staff ID
        // 3. Search by patient ID
        User user = users
                .findByEmailIgnoreCase(identifier)
                .or(() -> users.findByStaffIdIgnoreCase(identifier))
                .or(() -> patients.findByPatientIdIgnoreCase(identifier).map(p -> p.user))
                .or(() -> findUniquePatientByPhone(identifier))
                .orElse(null);

        if (user == null ||
                !encoder.matches(
                        request.password(),
                        user.passwordHash
                )) {
            auditLogService.logWithStatus("LOGIN", "AUTH", null, "Failed login attempt for " + identifier, "FAILURE");
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "error",
                            "Invalid credentials"
                    ));
        }

        if (Boolean.FALSE.equals(user.enabled)) {
            auditLogService.logWithStatus(
                    "LOGIN",
                    "AUTH",
                    user.id,
                    "Pending account login attempt",
                    "DENIED"
            );
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "error",
                            "Account setup is pending. Use your invitation link."
                    ));
        }

        String patientId = null;
        String staffId = user.staffId;

        // Staff must have an active account
        if (user.role != User.Role.PATIENT) {
            Optional<Staff> staffProfile = staff.findByUserId(user.id);

            if (staffProfile.isEmpty() || !staffProfile.get().active) {
                auditLogService.logWithStatus("LOGIN", "AUTH", user.id, "Inactive staff login attempt", "DENIED");
                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "error",
                                "Staff account is inactive"
                        ));
            }
        } else {
            // Ensure patient has patientId and QR token generated
            Optional<Patient> patientOpt = patients.findByUserId(user.id);
            if (patientOpt.isPresent()) {
                Patient patient = patientOpt.get();
                if (patient.patientId == null || patient.patientId.isBlank()) {
                    patient.patientId = "PID-" + String.format("%04d", patient.id);
                    patients.save(patient);
                }
                patientId = patient.patientId;

                if (qrCodes.findByPatientId(patient.id).isEmpty()) {
                    PatientQr qr = new PatientQr();
                    qr.patient = patient;
                    qr.qrToken = UUID.randomUUID().toString();
                    qrCodes.save(qr);
                }

            }
        }

        // Generate JWT token
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("medicare-connect")
                .subject(user.id.toString())
                .issuedAt(now)
                .expiresAt(now.plusMillis(jwtExpirationMs))
                .claim(
                        "roles",
                        List.of(user.role.name())
                )
                .claim("fullName", user.fullName)
                .claim("email", user.email)
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        String token = jwtEncoder.encode(
                JwtEncoderParameters.from(
                        header,
                        claims
                )
        ).getTokenValue();

        auditLogService.logWithStatus("LOGIN", "AUTH", user.id, "User logged in with role " + user.role, "SUCCESS");

        return ResponseEntity.ok(
                new AuthResponse(
                        token,
                        user.id,
                        user.fullName,
                        user.role.name(),
                        patientId,
                        staffId
                )
        );
    }

    private Optional<User> findUniquePatientByPhone(String phone) {
        List<User> matchingPatients = users.findByPhoneIgnoreCase(phone)
                .stream()
                .filter(user -> user.role == User.Role.PATIENT)
                .toList();

        return matchingPatients.size() == 1
                ? Optional.of(matchingPatients.get(0))
                : Optional.empty();
    }
}
