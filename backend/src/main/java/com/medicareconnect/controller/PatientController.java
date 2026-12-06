package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.PatientRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Positive;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;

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
            Instant registeredAt,
            Double heightCm,
            Double weightKg,
            String emergencyContact
    ) {}

    public record Update(
            @Size(max = 255) String fullName,
            @Size(max = 255) String phone,
            @Size(max = 255) String gender,
            @Size(max = 255) String address,
            LocalDate dateOfBirth,
            @Size(max = 20) String bloodGroup,
            @Size(max = 2000) String allergies,
            @Size(max = 12) String nationalId,
            @Positive Double heightCm,
            @Positive Double weightKg,
            @Size(max = 20) String emergencyContact
    ) {}

    // Retrieve the logged-in patient's profile

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public Profile myProfile(
            @AuthenticationPrincipal Jwt jwt) {

        Patient patient = getCurrentPatient(jwt);

        return toProfile(patient);

    }

    // Update patient profile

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

            patient.gender =
                    request.gender().trim();

        }

        if (request.address() != null) {

            patient.address =
                    request.address().trim();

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

        // Validate Sri Lankan NIC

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

        // Update blood group

        if (request.bloodGroup() != null) {

            String bloodGroup =
                    request.bloodGroup().trim();

            Set<String> validGroups = Set.of(
                    "A+", "A-",
                    "B+", "B-",
                    "AB+", "AB-",
                    "O+", "O-",
                    "Unknown"
            );

            if (!bloodGroup.isEmpty() &&
                    !validGroups.contains(bloodGroup)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid blood group"
                );

            }

            patient.bloodGroup =
                    bloodGroup.isEmpty()
                            ? null
                            : bloodGroup;

        }

        // Update allergies

        if (request.allergies() != null) {

            String allergies =
                    request.allergies().trim();

            patient.allergies =
                    allergies.isEmpty()
                            ? null
                            : allergies;

        }

        // Update height

        if (request.heightCm() != null) {

            if (!Double.isFinite(request.heightCm())
                    || request.heightCm() > 300) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid height"
                );

            }

            patient.heightCm =
                    request.heightCm();

        }

        // Update weight

        if (request.weightKg() != null) {

            if (!Double.isFinite(request.weightKg())
                    || request.weightKg() > 700) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid weight"
                );

            }

            patient.weightKg =
                    request.weightKg();

        }

        // Update emergency contact

        if (request.emergencyContact() != null) {

            String contact =
                    request.emergencyContact().trim();

            if (!contact.isEmpty() &&
                    !contact.matches(
                            "\\+?[0-9\\s()-]{8,20}"
                    )) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid emergency contact number"
                );

            }

            patient.emergencyContact =
                    contact.isEmpty() ? null : contact;

        }

        patients.save(patient);

        return toProfile(patient);

    }

    // Retrieve authenticated patient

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

    // Convert database entity to API response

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
                patient.registeredAt,
                patient.heightCm,
                patient.weightKg,
                patient.emergencyContact
        );

    }
}