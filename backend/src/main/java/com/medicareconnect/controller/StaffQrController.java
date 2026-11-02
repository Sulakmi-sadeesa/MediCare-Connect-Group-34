package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.PatientQr;
import com.medicareconnect.repository.PatientQrRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/staff/qr")
public class StaffQrController {

    private final PatientQrRepository qrRepository;

    public StaffQrController(
            PatientQrRepository qrRepository
    ) {
        this.qrRepository = qrRepository;
    }

    // Verify a scanned patient QR token
    @PostMapping("/verify")
    public ResponseEntity<?> verifyQr(
            @RequestBody VerifyQrRequest request
    ) {

        // Check missing token
        if (request == null ||
                request.qrToken() == null ||
                request.qrToken().isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "valid", false,
                            "message", "QR token is required"
                    )
            );
        }

        String token = request.qrToken().trim();

        // Check token format
        try {
            UUID.fromString(token);
        } catch (IllegalArgumentException ex) {

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "valid", false,
                            "message", "Invalid QR token format"
                    )
            );
        }

        // Search token in database
        Optional<PatientQr> qrRecord =
                qrRepository.findByQrToken(token);

        if (qrRecord.isEmpty()) {

            return ResponseEntity.ok(
                    Map.of(
                            "valid", false,
                            "message", "QR code not recognized"
                    )
            );
        }

        // Find associated patient
        PatientQr patientQr = qrRecord.get();
        Patient patient = patientQr.patient;

        if (patient == null || patient.user == null) {

            return ResponseEntity.ok(
                    Map.of(
                            "valid", false,
                            "message", "Patient record not found"
                    )
            );
        }

        // Return limited identification details
        return ResponseEntity.ok(
                Map.of(
                        "valid", true,
                        "message", "QR verified successfully",
                        "patientId", patient.id,
                        "patientName", patient.user.fullName
                )
        );
    }

    // Request body
    public record VerifyQrRequest(String qrToken) {
    }
}
