// The PrescriptionController class provides RESTful API endpoints to manage prescriptions.
// Patients can retrieve their own prescriptions, and staff members can create new prescriptions for patients.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
public class PrescriptionController {

    private final PrescriptionRepository prescriptions;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public PrescriptionController(
            PrescriptionRepository prescriptions,
            PatientRepository patients,
            DoctorRepository doctors) {

        this.prescriptions = prescriptions;
        this.patients = patients;
        this.doctors = doctors;
    }

    public record PrescriptionView(
            Long id,
            String doctorName,
            String instructions,
            LocalDateTime createdAt
    ) {}

    public record NewPrescription(
            @NotNull Long patientId,
            @NotNull Long doctorId,
            @NotBlank String instructions
    ) {}

    @GetMapping("/api/prescriptions/me")
    public List<PrescriptionView> myPrescriptions(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        return prescriptions
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @PostMapping("/api/clinical/prescriptions")
    public ResponseEntity<?> createPrescription(
            @Valid @RequestBody NewPrescription request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        Doctor doctor = doctors.findById(request.doctorId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Doctor not found"
                        )
                );

        Prescription prescription = new Prescription();
        prescription.patient = patient;
        prescription.doctor = doctor;
        prescription.instructions = request.instructions();
        prescription.createdAt = LocalDateTime.now();

        prescriptions.save(prescription);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", prescription.id));
    }

    private PrescriptionView toView(Prescription prescription) {

        return new PrescriptionView(
                prescription.id,
                prescription.doctor.name,
                prescription.instructions,
                prescription.createdAt
        );
    }
}
