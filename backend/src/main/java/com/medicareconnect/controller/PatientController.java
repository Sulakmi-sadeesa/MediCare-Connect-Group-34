// Patient profile management, including retrieving and updating patient information, with authentication and authorization checks.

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
            String allergies
    ) {}

    public record Update(
            @Size(max = 255) String fullName,
            @Size(max = 255) String phone,
            @Size(max = 255) String gender,
            @Size(max = 255) String address,
            LocalDate dateOfBirth,
            @Size(max = 20) String bloodGroup,
            @Size(max = 2000) String allergies
    ) {}

    @GetMapping("/me")
    public Profile myProfile(
            @AuthenticationPrincipal Jwt jwt) {

        Patient patient = getCurrentPatient(jwt);
        return toProfile(patient);
    }

    @PutMapping("/me")
    @Transactional
    public Profile updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody Update request) {

        Patient patient = getCurrentPatient(jwt);

        if (request.fullName() != null) {
            String fullName = request.fullName().trim();
            if (fullName.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Full name cannot be blank"
                );
            }
            patient.user.fullName = fullName;
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            patient.user.phone = request.phone().trim();
        }
        if (request.gender() != null) {
            patient.gender = request.gender();
        }
        if (request.address() != null) {
            patient.address = request.address();
        }
        if (request.dateOfBirth() != null) {
            patient.dateOfBirth = request.dateOfBirth();
        }
        if (request.bloodGroup() != null) {
            patient.bloodGroup = request.bloodGroup();
        }
        if (request.allergies() != null) {
            patient.allergies = request.allergies();
        }

        patients.save(patient);

        return toProfile(patient);
    }

    private Patient getCurrentPatient(Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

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
            pid = "PID-" + String.format("%04d", patient.id);
            patient.patientId = pid;
            patients.save(patient);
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
                patient.allergies
        );
    }
}
