package com.medicareconnect.controller;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.PatientQr;
import com.medicareconnect.repository.PatientQrRepository;
import com.medicareconnect.repository.StaffRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/staff/qr")
public class StaffQrController {

    private final PatientQrRepository qrRepository;
    private final StaffRepository staffRepository;

    public StaffQrController(
            PatientQrRepository qrRepository,
            StaffRepository staffRepository
    ) {
        this.qrRepository = qrRepository;
        this.staffRepository = staffRepository;
    }

    @PostMapping("/verify")
    @Transactional(readOnly = true)
    public ResponseEntity<?> verifyQr(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody VerifyQrRequest request
    ) {
        requireActiveStaff(jwt);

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

        String patientCode = patient.patientId != null
                ? patient.patientId
                : "PID-" + String.format("%04d", patient.id);

        return ResponseEntity.ok(
                Map.of(
                        "valid", true,
                        "message", "QR verified successfully",
                        "patientId", patient.id,
                        "patientCode", patientCode,
                        "patientName", patient.user.fullName
                )
        );
    }

    private void requireActiveStaff(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        final Long userId;
        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authentication token"
            );
        }

        staffRepository.findByUserId(userId)
                .filter(staff -> staff.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Active staff account required"
                ));
    }

    public record VerifyQrRequest(String qrToken) {
    }
}
