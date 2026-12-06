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
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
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

    @PostMapping("/api/staff/qr/verify")
    @Transactional(readOnly = true)
    public ResponseEntity<?> verifyQr(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody VerifyQrRequest request
    ) {
        requireActiveStaff(jwt);
        if (request == null || request.qrToken() == null ||
                request.qrToken().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "valid", false,
                    "message", "QR token is required"
            ));
        }

        String token = request.qrToken().trim();
        try {
            UUID.fromString(token);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "valid", false,
                    "message", "Invalid QR token format"
            ));
        }

        Optional<PatientQr> qrRecord = qrRepository.findByQrToken(token);
        if (qrRecord.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "valid", false,
                    "message", "QR code not recognized"
            ));
        }

        Patient patient = qrRecord.get().patient;
        if (patient == null || patient.user == null) {
            return ResponseEntity.ok(Map.of(
                    "valid", false,
                    "message", "Patient record not found"
            ));
        }

        return ResponseEntity.ok(Map.of(
                "valid", true,
                "message", "QR verified successfully",
                "patientId", patient.id,
                "patientCode", patientCode(patient),
                "patientName", patient.user.fullName
        ));
    }

    @PostMapping("/api/patients/qr/resolve")
    @Transactional(readOnly = true)
    public QrResolveResponse resolveForScanner(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody VerifyQrRequest request
    ) {
        requireActiveStaff(jwt);
        if (request == null || request.qrToken() == null ||
                request.qrToken().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "QR token is required"
            );
        }

        String token = request.qrToken().trim();
        try {
            UUID.fromString(token);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid QR token format"
            );
        }

        PatientQr qr = qrRepository.findByQrToken(token)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "QR code not recognized"
                ));
        Patient patient = qr.patient;
        if (patient == null || patient.user == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Patient record not found"
            );
        }

        return new QrResolveResponse(
                patient.id,
                patientCode(patient),
                patient.user.fullName,
                patient.dateOfBirth != null ? patient.dateOfBirth.toString() : null
        );
    }

    private String patientCode(Patient patient) {
        return patient.patientId != null
                ? patient.patientId
                : "PID-" + String.format("%04d", patient.id);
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

    public record QrResolveResponse(Long id, String patientId, String name, String dateOfBirth) {
    }
}
