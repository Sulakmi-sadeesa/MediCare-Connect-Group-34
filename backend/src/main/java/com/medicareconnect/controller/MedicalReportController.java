// The MedicalReportController class provides RESTful API endpoints to manage medical reports.
// Staff members can create new reports for patients, and patients can retrieve their own reports.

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
public class MedicalReportController {

    private final MedicalReportRepository reports;
    private final PatientRepository patients;

    public MedicalReportController(
            MedicalReportRepository reports,
            PatientRepository patients) {

        this.reports = reports;
        this.patients = patients;
    }

    public record ReportView(
            Long id,
            String title,
            String summary,
            LocalDateTime createdAt
    ) {}

    public record NewReport(
            @NotNull Long patientId,
            @NotBlank String title,
            String summary
    ) {}

    @GetMapping("/api/reports/me")
    public List<ReportView> myReports(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        return reports
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @PostMapping("/api/clinical/reports")
    public ResponseEntity<?> createReport(
            @Valid @RequestBody NewReport request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        MedicalReport report = new MedicalReport();
        report.patient = patient;
        report.title = request.title();
        report.summary = request.summary();
        report.createdAt = LocalDateTime.now();

        reports.save(report);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", report.id));
    }

    private ReportView toView(MedicalReport report) {

        return new ReportView(
                report.id,
                report.title,
                report.summary,
                report.createdAt
        );
    }
}
