package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.PatientRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.Instant;
import java.util.Locale;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientRepository patients;

    public PatientController(PatientRepository patients) {
        this.patients = patients;
    }

    public record Profile(
            Long id,
            String patientId,
            String name,
            String email,
            String phone,
            String gender,
            String address,
            LocalDate dateOfBirth,
            String bloodGroup,
            String allergies,
            String nationalId,
            Instant registeredAt
    ) {}

    public record Update(
            @Size(max = 255) String fullName,
            @Size(max = 255) String phone,
            @Size(max = 255) String gender,
            @Size(max = 255) String address,
            LocalDate dateOfBirth,
            @Size(max = 20) String bloodGroup,
            @Size(max = 2000) String allergies,
            @Size(max = 12) String nationalId
    ) {}

    // Retrieve the logged-in patient's profile
    @GetMapping("/me")
    public Profile myProfile(
            @AuthenticationPrincipal Jwt jwt) {

        Patient patient = getCurrentPatient(jwt);

        return toProfile(patient);
    }

    // Update the logged-in patient's profile
    @PutMapping("/me")
    @Transactional
    public Profile updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody Update request) {

        Patient patient = getCurrentPatient(jwt);

        if (request.fullName() != null) {

            String fullName =
                    request.fullName().trim();

            if (fullName.isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Full name cannot be blank"
                );
            }

            patient.user.fullName = fullName;
        }

        if (request.phone() != null &&
                !request.phone().isBlank()) {

            patient.user.phone =
                    request.phone().trim();
        }

        if (request.gender() != null) {

            patient.gender = request.gender();
        }

        if (request.address() != null) {

            patient.address = request.address();
        }

        if (request.dateOfBirth() != null) {

            if (request.dateOfBirth().isAfter(
                    LocalDate.now())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Date of birth cannot be in the future"
                );
            }

            patient.dateOfBirth =
                    request.dateOfBirth();
        }

        if (request.bloodGroup() != null) {

            patient.bloodGroup =
                    request.bloodGroup();
        }

        if (request.allergies() != null) {

            patient.allergies =
                    request.allergies();
        }

        // Validate Sri Lankan NIC number
        if (request.nationalId() != null) {

            String nic = request.nationalId()
                    .trim()
                    .toUpperCase(Locale.ROOT);

            if (!nic.isEmpty() &&
                    !nic.matches(
                            "(?:[0-9]{9}[VX]|[0-9]{12})"
                    )) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid Sri Lankan NIC format"
                );
            }

            patient.nationalId =
                    nic.isEmpty() ? null : nic;
        }

        patients.save(patient);

        return toProfile(patient);
    }

    private Patient getCurrentPatient(Jwt jwt) {

        if (jwt == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        Long userId =
                Long.valueOf(jwt.getSubject());

        return patients.findByUserId(userId)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );
    }

    private Profile toProfile(Patient patient) {

        String pid = patient.patientId;

        if (pid == null || pid.isBlank()) {

            pid = "PID-" +
                    String.format(
                            "%04d",
                            patient.user.id
                    );
        }

        return new Profile(
                patient.id,
                pid,
                patient.user.fullName,
                patient.user.email,
                patient.user.phone,
                patient.gender,
                patient.address,
                patient.dateOfBirth,
                patient.bloodGroup,
                patient.allergies,
                patient.nationalId,
                patient.registeredAt
        );
    }
}