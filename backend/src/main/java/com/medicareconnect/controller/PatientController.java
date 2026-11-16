package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.PatientRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Set;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientRepository patients;

    private static final Set<String> BLOOD_GROUPS = Set.of(
            "A+", "A-", "B+", "B-",
            "AB+", "AB-", "O+", "O-"
    );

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
            String allergies
    ) {}

    public record Update(
            String phone,
            String gender,
            String address,
            LocalDate dateOfBirth,
            String bloodGroup,
            String allergies
    ) {}

    @GetMapping("/me")
    @Transactional
    public Profile myProfile(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Patient patient = getCurrentPatient(jwt);
        return toProfile(patient);
    }

    @PutMapping("/me")
    @Transactional
    public Profile updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Update request
    ) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Profile information is required"
            );
        }

        Patient patient = getCurrentPatient(jwt);

        validateUpdate(request);

        if (request.phone() != null) {
            patient.user.phone = request.phone().trim();
        }

        if (request.gender() != null) {
            patient.gender = request.gender().trim();
        }

        if (request.address() != null) {
            patient.address = request.address().trim();
        }

        if (request.dateOfBirth() != null) {
            patient.dateOfBirth = request.dateOfBirth();
        }

        if (request.bloodGroup() != null) {
            patient.bloodGroup =
                    request.bloodGroup().trim().toUpperCase();
        }

        if (request.allergies() != null) {
            patient.allergies = request.allergies().trim();
        }

        patients.save(patient);

        return toProfile(patient);
    }

    private void validateUpdate(Update request) {

        if (request.phone() != null) {
            String phone = request.phone().trim();

            if (!phone.matches("\\+?[0-9]{9,15}")) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid phone number"
                );
            }
        }

        if (request.gender() != null) {
            String gender = request.gender().trim();

            if (gender.length() > 30) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid gender value"
                );
            }
        }

        if (request.address() != null &&
                request.address().length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Address is too long"
            );
        }

        if (request.dateOfBirth() != null &&
                request.dateOfBirth().isAfter(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date of birth cannot be in the future"
            );
        }

        if (request.bloodGroup() != null &&
                !request.bloodGroup().isBlank() &&
                !BLOOD_GROUPS.contains(
                        request.bloodGroup().trim().toUpperCase()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid blood group"
            );
        }

        if (request.allergies() != null &&
                request.allergies().length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allergies information is too long"
            );
        }
    }

    private Patient getCurrentPatient(Jwt jwt) {

        if (jwt == null ||
                jwt.getSubject() == null ||
                jwt.getSubject().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        Long userId;

        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authentication subject"
            );
        }

        return patients.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );
    }

    private Profile toProfile(Patient patient) {

        String patientId = patient.patientId;

        if (patientId == null || patientId.isBlank()) {
            patientId = "PID-" +
                    String.format("%04d", patient.id);

            patient.patientId = patientId;
            patients.save(patient);
        }

        return new Profile(
                patient.id,
                patientId,
                patient.user.fullName,
                patient.user.email,
                patient.user.phone,
                patient.gender,
                patient.address,
                patient.dateOfBirth,
                patient.bloodGroup,
                patient.allergies
        );
    }
}
