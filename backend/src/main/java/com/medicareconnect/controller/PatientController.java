//Patient profile management, including retrieving and updating patient information, with authentication and authorization checks.

package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.PatientRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
            String name,
            String email,
            String phone,
            String gender,
            String address,
            LocalDate dateOfBirth
    ) {}

    public record Update(
            String gender,
            String address,
            LocalDate dateOfBirth
    ) {}

    @GetMapping("/me")
    public Profile myProfile(
            @AuthenticationPrincipal Jwt jwt) {

        Patient patient = getCurrentPatient(jwt);
        return toProfile(patient);
    }

    @PutMapping("/me")
    public Profile updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Update request) {

        Patient patient = getCurrentPatient(jwt);

        patient.gender = request.gender();
        patient.address = request.address();
        patient.dateOfBirth = request.dateOfBirth();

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

        return new Profile(
                patient.id,
                patient.user.fullName,
                patient.user.email,
                patient.user.phone,
                patient.gender,
                patient.address,
                patient.dateOfBirth
        );
    }
}
