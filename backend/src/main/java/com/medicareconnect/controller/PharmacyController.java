package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/pharmacy")
public class PharmacyController {

    private final MedicineRepository medicines;
    private final PrescriptionRepository prescriptions;
    private final DispensingRecordRepository dispensing;
    private final StaffRepository staff;
    private final PatientRepository patients;
    private final AuditLogService auditLogService;
    private final EntityManager entityManager;

    public PharmacyController(
            MedicineRepository medicines,
            PrescriptionRepository prescriptions,
            DispensingRecordRepository dispensing,
            StaffRepository staff,
            PatientRepository patients,
            AuditLogService auditLogService,
            EntityManager entityManager
    ) {
        this.medicines = medicines;
        this.prescriptions = prescriptions;
        this.dispensing = dispensing;
        this.staff = staff;
        this.patients = patients;
        this.auditLogService = auditLogService;
        this.entityManager = entityManager;
    }

    public record MedicineRequest(
            @NotBlank String name,
            @NotNull @Min(0) Integer stockQuantity,
            @NotNull @Min(0) Integer reorderLevel
    ) {}

    public record StockUpdate(
            @NotNull Integer change
    ) {}

    public record MedicineView(
            Long id,
            String name,
            Integer stockQuantity,
            Integer reorderLevel,
            boolean lowStock,
            boolean active
    ) {}

    public record DispensingView(
            Long id,
            Long prescriptionId,
            String medicineName,
            Integer quantity,
            LocalDateTime dispensedAt
    ) {}

    public record VerificationView(
            Long prescriptionId,
            LocalDateTime verifiedAt,
            String verifiedBy
    ) {}

    public record MedicationHistoryView(
            Long dispensingRecordId,
            String patientCode,
            String patientName,
            Long prescriptionId,
            String doctorName,
            String medicineName,
            Integer quantity,
            LocalDateTime dispensedAt,
            String dispensedBy
    ) {}

    // List medicines in the pharmacy
    @GetMapping("/medicines")
    @Transactional(readOnly = true)
    public List<MedicineView> getMedicines(
            @AuthenticationPrincipal Jwt jwt
    ) {
        requirePharmacyStaff(jwt);

        return medicines.findAllByOrderByNameAsc()
                .stream()
                .map(this::toView)
                .toList();
    }

    // Add a new medicine to inventory
    @PostMapping("/medicines")
    @Transactional
    public ResponseEntity<MedicineView> addMedicine(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody MedicineRequest request
    ) {
        requirePharmacyStaff(jwt);

        String normalized = normalize(request.name());

        if (medicines.findByNormalizedName(normalized)
                .isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Medicine already exists"
            );
        }

        Medicine medicine = new Medicine();

        medicine.name = request.name().trim();
        medicine.normalizedName = normalized;
        medicine.stockQuantity = request.stockQuantity();
        medicine.reorderLevel = request.reorderLevel();

        medicines.saveAndFlush(medicine);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toView(medicine));
    }

    // Increase or decrease available stock
    @PatchMapping("/medicines/{id}/stock")
    @Transactional
    public MedicineView updateStock(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody StockUpdate request
    ) {
        requirePharmacyStaff(jwt);

        Medicine medicine = entityManager.find(
                Medicine.class,
                id,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (medicine == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medicine not found"
            );
        }

        long newQuantity =
                (long) medicine.stockQuantity +
                request.change();

        if (newQuantity < 0 ||
                newQuantity > Integer.MAX_VALUE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid stock quantity"
            );
        }

        medicine.stockQuantity = (int) newQuantity;

        medicines.saveAndFlush(medicine);

        return toView(medicine);
    }

    @PostMapping("/prescriptions/{prescriptionId}/verify")
    @Transactional
    public VerificationView verifyPrescription(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long prescriptionId
    ) {
        Staff currentStaff = requirePharmacyStaff(jwt);
        Prescription prescription = entityManager.find(
                Prescription.class,
                prescriptionId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (prescription == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Prescription not found"
            );
        }

        if (prescription.dispensedAt != null ||
                !dispensing
                        .findByPrescriptionIdOrderByDispensedAtDesc(
                                prescriptionId
                        ).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Dispensed prescriptions cannot be re-verified"
            );
        }

        if (prescription.medicines == null ||
                prescription.medicines.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Prescription has no medicine items"
            );
        }

        if (prescription.verifiedAt == null) {
            for (Prescription.MedicineItem item :
                    prescription.medicines) {
                if (item.quantity == null || item.quantity <= 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Prescription contains an invalid quantity"
                    );
                }

                Medicine medicine = medicines
                        .findByNormalizedName(
                                normalize(item.medicineName)
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Medicine is not available in inventory: "
                                                + item.medicineName
                                )
                        );

                if (!medicine.active) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Medicine is inactive: " + medicine.name
                    );
                }
            }

            prescription.verifiedBy = currentStaff;
            prescription.verifiedAt = LocalDateTime.now();
            prescriptions.saveAndFlush(prescription);
            auditLogService.log(
                    "VERIFY",
                    "PRESCRIPTION",
                    prescription.id,
                    "Prescription verified for dispensing"
            );
        }

        return new VerificationView(
                prescription.id,
                prescription.verifiedAt,
                prescription.verifiedBy != null
                        ? prescription.verifiedBy.user.fullName
                        : currentStaff.user.fullName
        );
    }

    // Dispense every medicine in a prescription
    @PostMapping("/prescriptions/{prescriptionId}/dispense")
    @Transactional
    public List<DispensingView> dispensePrescription(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long prescriptionId
    ) {
        Staff currentStaff = requirePharmacyStaff(jwt);

        // Lock prescription to prevent concurrent dispensing
        Prescription prescription = entityManager.find(
                Prescription.class,
                prescriptionId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (prescription == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Prescription not found"
            );
        }

        if (prescription.medicines == null ||
                prescription.medicines.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Prescription has no medicine items"
            );
        }

        if (prescription.verifiedAt == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Prescription must be verified before dispensing"
            );
        }

        // Do not dispense an already dispensed prescription
        if (!dispensing
                .findByPrescriptionIdOrderByDispensedAtDesc(
                        prescriptionId
                ).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Prescription already dispensed"
            );
        }

        // Combine quantities when the same medicine repeats
        Map<Long, Integer> requiredStock =
                new TreeMap<>();

        Map<Integer, Medicine> itemMedicines =
                new HashMap<>();

        for (int i = 0;
             i < prescription.medicines.size();
             i++) {

            Prescription.MedicineItem item =
                    prescription.medicines.get(i);

            if (item.quantity == null ||
                    item.quantity <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid prescribed quantity"
                );
            }

            String normalized = normalize(
                    item.medicineName
            );

            Medicine medicine = medicines
                    .findByNormalizedName(normalized)
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Medicine not found in inventory: "
                                            + item.medicineName
                            )
                    );

            if (!medicine.active) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Medicine is inactive: " + medicine.name
                );
            }

            itemMedicines.put(i, medicine);

            try {
                requiredStock.merge(
                        medicine.id,
                        item.quantity,
                        Math::addExact
                );
            } catch (ArithmeticException ex) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid total quantity"
                );
            }
        }

        // Lock stock rows in ID order
        Map<Long, Medicine> lockedMedicines =
                new HashMap<>();

        for (Map.Entry<Long, Integer> entry :
                requiredStock.entrySet()) {

            Medicine medicine = entityManager.find(
                    Medicine.class,
                    entry.getKey(),
                    LockModeType.PESSIMISTIC_WRITE
            );

            if (medicine == null ||
                    !medicine.active ||
                    medicine.stockQuantity <
                            entry.getValue()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Insufficient or unavailable stock"
                );
            }

            lockedMedicines.put(medicine.id, medicine);
        }

        // Reduce stock after validating all medicines
        for (Map.Entry<Long, Integer> entry :
                requiredStock.entrySet()) {

            Medicine medicine =
                    lockedMedicines.get(entry.getKey());

            medicine.stockQuantity -= entry.getValue();
        }

        List<DispensingRecord> records =
                new ArrayList<>();
        LocalDateTime dispensedAt = LocalDateTime.now();

        // Record each dispensed prescription item
        for (int i = 0;
             i < prescription.medicines.size();
             i++) {

            Prescription.MedicineItem item =
                    prescription.medicines.get(i);

            Medicine medicine =
                    itemMedicines.get(i);

            DispensingRecord record =
                    new DispensingRecord();

            record.prescription = prescription;
            record.medicine = medicine;
            record.staff = currentStaff;
            record.prescriptionItemIndex = i;
            record.quantity = item.quantity;
            record.dispensedAt = dispensedAt;

            records.add(record);
        }

        dispensing.saveAllAndFlush(records);
        prescription.dispensedBy = currentStaff;
        prescription.dispensedAt = dispensedAt;
        prescriptions.saveAndFlush(prescription);
        auditLogService.log(
                "DISPENSE",
                "PRESCRIPTION",
                prescription.id,
                "Prescription medicines dispensed"
        );

        return records.stream()
                .map(this::toDispensingView)
                .toList();
    }

    // View dispensing records for a prescription
    @GetMapping("/prescriptions/{prescriptionId}/dispensing")
    @Transactional(readOnly = true)
    public List<DispensingView> dispensingHistory(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long prescriptionId
    ) {
        requirePharmacyStaff(jwt);

        return dispensing
                .findByPrescriptionIdOrderByDispensedAtDesc(
                        prescriptionId
                )
                .stream()
                .map(this::toDispensingView)
                .toList();
    }

    @GetMapping("/dispensing")
    @Transactional(readOnly = true)
    public List<MedicationHistoryView> allDispensingHistory(
            @AuthenticationPrincipal Jwt jwt
    ) {
        requirePharmacyStaff(jwt);

        return dispensing.findAllByOrderByDispensedAtDesc()
                .stream()
                .map(this::toMedicationHistoryView)
                .toList();
    }

    @GetMapping("/patients/{patientCode}/medication-history")
    @Transactional(readOnly = true)
    public List<MedicationHistoryView> medicationHistory(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String patientCode
    ) {
        requirePharmacyStaff(jwt);
        Patient patient = patients
                .findByPatientIdIgnoreCase(patientCode)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        return dispensing
                .findByPrescriptionPatientIdOrderByDispensedAtDesc(
                        patient.id
                )
                .stream()
                .map(this::toMedicationHistoryView)
                .toList();
    }

    // Check whether the logged-in user is pharmacy staff
    private Staff requirePharmacyStaff(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        Long userId;

        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid token"
            );
        }

        Staff currentStaff = staff.findByUserId(userId)
                .filter(s -> s.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );

        User.Role role = currentStaff.user.role;

        if (role != User.Role.PHARMACIST &&
                role != User.Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Pharmacy access required"
            );
        }

        return currentStaff;
    }

    // Normalize medicine names for inventory matching
    private String normalize(String name) {
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Medicine name is required"
            );
        }

        return name.trim()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
    }

    // Convert medicine entity into an API response
    private MedicineView toView(Medicine medicine) {
        return new MedicineView(
                medicine.id,
                medicine.name,
                medicine.stockQuantity,
                medicine.reorderLevel,
                medicine.isLowStock(),
                medicine.active
        );
    }

    // Convert dispensing entity into an API response
    private DispensingView toDispensingView(
            DispensingRecord record
    ) {
        return new DispensingView(
                record.id,
                record.prescription.id,
                record.medicine.name,
                record.quantity,
                record.dispensedAt
        );
    }

    private MedicationHistoryView toMedicationHistoryView(
            DispensingRecord record
    ) {
        Patient patient = record.prescription.patient;
        return new MedicationHistoryView(
                record.id,
                patient.patientId,
                patient.user.fullName,
                record.prescription.id,
                record.prescription.doctor.name,
                record.medicine.name,
                record.quantity,
                record.dispensedAt,
                record.staff.user.fullName
        );
    }
}
