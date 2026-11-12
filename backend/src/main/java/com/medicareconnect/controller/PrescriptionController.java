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
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
public class PrescriptionController {

    private final PrescriptionRepository prescriptions;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final StaffRepository staff;

    public PrescriptionController(
            PrescriptionRepository prescriptions,
            PatientRepository patients,
            DoctorRepository doctors,
            StaffRepository staff
    ) {
        this.prescriptions = prescriptions;
        this.patients = patients;
        this.doctors = doctors;
        this.staff = staff;
    }

    public record MedicineRequest(
            @NotBlank String medicineName,
            @NotBlank String dosage,
            @NotBlank String frequency,
            @NotNull @Min(1) @Max(365) Integer durationDays,
            @NotNull @Min(1) Integer quantity,
            String notes
    ) {}

    public record NewPrescription(
            @NotNull Long patientId,
            Long doctorId,
            String instructions,
            @NotEmpty List<@Valid MedicineRequest> medicines
    ) {}

    public record MedicineView(
            String medicineName,
            String dosage,
            String frequency,
            Integer durationDays,
            Integer quantity,
            String notes
    ) {}

    public record PrescriptionView(
            Long id,
            String doctorName,
            String instructions,
            LocalDateTime createdAt,
            List<MedicineView> medicines
    ) {}

    // Patients can view their own prescriptions
    @GetMapping("/api/prescriptions/me")
    @Transactional(readOnly = true)
    public List<PrescriptionView> myPrescriptions(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        return prescriptions
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    // Authenticated doctors can issue prescriptions
    @PostMapping("/api/clinical/prescriptions")
    @Transactional
    public ResponseEntity<Map<String, Long>> createPrescription(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody NewPrescription request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        // Check the active staff profile
        Staff currentStaff = staff.findByUserId(userId)
                .filter(s -> s.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );

        // Only doctors can issue prescriptions
        if (currentStaff.user.role != User.Role.DOCTOR) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor account required"
            );
        }

        // Match the doctor profile to the logged-in user
        Doctor doctor = doctors.findAll()
                .stream()
                .filter(d ->
                        d.user != null &&
                        d.user.id.equals(userId) &&
                        d.active
                )
                .findFirst()
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active doctor profile not found"
                        )
                );

        // Reject attempts to use another doctor's identity
        if (request.doctorId() != null &&
                !request.doctorId().equals(doctor.id)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor identity mismatch"
            );
        }

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        Prescription prescription = new Prescription();

        prescription.patient = patient;
        prescription.doctor = doctor;
        prescription.instructions = request.instructions();
        prescription.createdAt = LocalDateTime.now();

        // Add medicine items to the prescription
        for (MedicineRequest item : request.medicines()) {
            Prescription.MedicineItem medicine =
                    new Prescription.MedicineItem(
                            item.medicineName().trim(),
                            item.dosage().trim(),
                            item.frequency().trim(),
                            item.durationDays(),
                            item.quantity(),
                            item.notes()
                    );

            prescription.medicines.add(medicine);
        }

        prescriptions.saveAndFlush(prescription);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of("id", prescription.id));
    }

    // Convert prescription records to API responses
    private PrescriptionView toView(
            Prescription prescription
    ) {
        List<MedicineView> medicines =
                prescription.medicines.stream()
                        .map(item -> new MedicineView(
                                item.medicineName,
                                item.dosage,
                                item.frequency,
                                item.durationDays,
                                item.quantity,
                                item.notes
                        ))
                        .toList();

        return new PrescriptionView(
                prescription.id,
                prescription.doctor.name,
                prescription.instructions,
                prescription.createdAt,
                medicines
        );
    }
}
