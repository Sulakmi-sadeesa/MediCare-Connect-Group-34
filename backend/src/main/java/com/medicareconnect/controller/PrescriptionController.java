// The PrescriptionController class provides RESTful API endpoints to manage prescriptions.
// Patients can retrieve their own prescriptions, doctors can create new prescriptions, and pharmacists can view prescriptions for dispensing.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;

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
    private final DispensingRecordRepository dispensing;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final StaffRepository staff;
    private final AuditLogService auditLogService;

    public PrescriptionController(
            PrescriptionRepository prescriptions,
            DispensingRecordRepository dispensing,
            PatientRepository patients,
            DoctorRepository doctors,
            StaffRepository staff,
            AuditLogService auditLogService
    ) {
        this.prescriptions = prescriptions;
        this.dispensing = dispensing;
        this.patients = patients;
        this.doctors = doctors;
        this.staff = staff;
        this.auditLogService = auditLogService;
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
            Long patientId,
            String patientCode,
            String patientName,
            String patientAllergies,
            String doctorName,
            String instructions,
            LocalDateTime createdAt,
            List<MedicineView> medicines
    ) {}

    public record PharmacyPrescriptionView(
            Long id,
            Long patientId,
            String patientCode,
            String patientName,
            String doctorName,
            String instructions,
            LocalDateTime createdAt,
            boolean verified,
            LocalDateTime verifiedAt,
            String verifiedBy,
            boolean dispensed,
            LocalDateTime dispensedAt,
            String dispensedBy,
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

    // Pharmacists and admins can view all prescriptions
    @GetMapping("/api/pharmacy/prescriptions")
    @Transactional(readOnly = true)
    public List<PharmacyPrescriptionView> allPrescriptions(
            @AuthenticationPrincipal Jwt jwt
    ) {
        requirePharmacyOrAdmin(jwt);

        return toPharmacyViews(
                prescriptions.findAllByOrderByCreatedAtDesc()
        );
    }

    // Pharmacists view a single prescription by ID
    @GetMapping("/api/pharmacy/prescriptions/{id}")
    @Transactional(readOnly = true)
    public PharmacyPrescriptionView getPrescriptionById(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        requirePharmacyOrAdmin(jwt);

        Prescription prescription = prescriptions.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));

        return toPharmacyViews(List.of(prescription)).get(0);
    }

    // Pharmacists view prescriptions by patient ID
    @GetMapping("/api/pharmacy/prescriptions/patient/{patientId}")
    @Transactional(readOnly = true)
    public List<PharmacyPrescriptionView> getPrescriptionsByPatient(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        requirePharmacyOrAdmin(jwt);

        return toPharmacyViews(
                prescriptions.findByPatientIdOrderByCreatedAtDesc(patientId)
        );
    }

    // Authenticated doctors can issue prescriptions
    @PostMapping("/api/clinical/prescriptions")
    @Transactional
    public ResponseEntity<Map<String, Object>> createPrescription(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody NewPrescription request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        Staff currentStaff = staff.findByUserId(userId)
                .filter(s -> s.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );

        // Only doctors and admins can issue prescriptions
        if (currentStaff.user.role != User.Role.DOCTOR && currentStaff.user.role != User.Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor account required"
            );
        }

        // Match the doctor profile to the logged-in user or find active doctor
        Doctor doctor = doctors.findAll()
                .stream()
                .filter(d ->
                        d.user != null &&
                        d.user.id.equals(userId) &&
                        d.active
                )
                .findFirst()
                .orElseGet(() -> {
                    if (request.doctorId() != null) {
                        return doctors.findById(request.doctorId()).orElse(null);
                    }
                    return doctors.findByActiveTrue().stream().findFirst().orElse(null);
                });

        if (doctor == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Active doctor profile not found"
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

        auditLogService.logWithStatus(
                "CREATE",
                "PRESCRIPTION",
                prescription.id,
                "Prescription issued for patient " + patient.patientId + " with " + prescription.medicines.size() + " medicines",
                "SUCCESS"
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", prescription.id,
                        "patientId", patient.id,
                        "doctorName", doctor.name,
                        "message", "Prescription created successfully"
                ));
    }

    private void requirePharmacyOrAdmin(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login required");
        }
        Long userId = Long.valueOf(jwt.getSubject());
        Staff s = staff.findByUserId(userId)
                .filter(st -> st.active)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Active staff profile required"));

        if (s.user.role != User.Role.PHARMACIST && s.user.role != User.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Pharmacy access required");
        }
    }

    // Convert prescription records to API responses
    private PrescriptionView toView(Prescription prescription) {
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
                prescription.patient.id,
                prescription.patient.patientId,
                prescription.patient.user.fullName,
                prescription.patient.allergies,
                prescription.doctor.name,
                prescription.instructions,
                prescription.createdAt,
                medicines
        );
    }

    private List<PharmacyPrescriptionView> toPharmacyViews(
            List<Prescription> prescriptionList
    ) {
        if (prescriptionList.isEmpty()) {
            return List.of();
        }

        List<Long> prescriptionIds = prescriptionList.stream()
                .map(prescription -> prescription.id)
                .toList();
        var dispensedIds = dispensing.findDispensedPrescriptionIds(
                prescriptionIds
        );

        return prescriptionList.stream()
                .map(prescription -> toPharmacyView(
                        prescription,
                        dispensedIds.contains(prescription.id)
                                || prescription.dispensedAt != null
                ))
                .toList();
    }

    private PharmacyPrescriptionView toPharmacyView(
            Prescription prescription,
            boolean dispensedStatus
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

        return new PharmacyPrescriptionView(
                prescription.id,
                prescription.patient.id,
                prescription.patient.patientId,
                prescription.patient.user.fullName,
                prescription.doctor.name,
                prescription.instructions,
                prescription.createdAt,
                prescription.verifiedAt != null,
                prescription.verifiedAt,
                prescription.verifiedBy != null
                        ? prescription.verifiedBy.user.fullName
                        : null,
                dispensedStatus,
                prescription.dispensedAt,
                prescription.dispensedBy != null
                        ? prescription.dispensedBy.user.fullName
                        : null,
                medicines
        );
    }
}
