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
public class MedicalReportController {

    private final MedicalReportRepository reports;
    private final PatientRepository patients;
    private final StaffRepository staff;

    public MedicalReportController(
            MedicalReportRepository reports,
            PatientRepository patients,
            StaffRepository staff
    ) {
        this.reports = reports;
        this.patients = patients;
        this.staff = staff;
    }

    public record ReportView(
            Long id,
            Long patientId,
            String title,
            String summary,
            String department,
            String status,
            LocalDateTime createdAt,
            LocalDateTime completedAt
    ) {}

    public record NewReport(
            @NotNull Long patientId,
            @NotBlank String title,
            String summary
    ) {}

    public record DepartmentReportRequest(
            @NotNull Long patientId,
            @NotBlank String title,
            @NotBlank String summary,
            @NotNull MedicalReport.Department department
    ) {}

    // Patients can view their completed reports
    @GetMapping("/api/reports/me")
    @Transactional(readOnly = true)
    public List<ReportView> myReports(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        return reports
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .filter(report ->
                        report.status ==
                        MedicalReport.Status.COMPLETED
                )
                .map(this::toView)
                .toList();
    }

    // Doctors can create consultation reports
    @PostMapping("/api/clinical/reports")
    @Transactional
    public ResponseEntity<Map<String, Long>> createReport(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody NewReport request
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        if (currentStaff.user.role != User.Role.DOCTOR &&
                currentStaff.user.role != User.Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor or admin access required"
            );
        }

        Patient patient = findPatient(request.patientId());

        MedicalReport report = new MedicalReport();

        report.patient = patient;
        report.createdBy = currentStaff;
        report.title = request.title().trim();
        report.summary = request.summary();
        report.department =
                MedicalReport.Department.CONSULTATION;
        report.status = MedicalReport.Status.COMPLETED;
        report.completedAt = LocalDateTime.now();

        reports.save(report);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", report.id));
    }

    // Department staff can create medical reports
    @PostMapping("/api/department/reports")
    @Transactional
    public ResponseEntity<ReportView> createDepartmentReport(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DepartmentReportRequest request
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        if (!canManageDepartment(
                currentStaff.user.role,
                request.department()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this department"
            );
        }

        Patient patient = findPatient(request.patientId());

        MedicalReport report = new MedicalReport();

        report.patient = patient;
        report.createdBy = currentStaff;
        report.title = request.title().trim();
        report.summary = request.summary();
        report.department = request.department();
        report.status = MedicalReport.Status.DRAFT;

        reports.save(report);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toView(report));
    }

    // Department staff can view their department's reports
    @GetMapping("/api/department/reports")
    @Transactional(readOnly = true)
    public List<ReportView> departmentReports(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam MedicalReport.Department department
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        if (!canManageDepartment(
                currentStaff.user.role,
                department
        )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this department"
            );
        }

        return reports
                .findByDepartmentOrderByCreatedAtDesc(department)
                .stream()
                .map(this::toView)
                .toList();
    }

    // Complete a draft report
    @PatchMapping("/api/department/reports/{id}/complete")
    @Transactional
    public ReportView completeReport(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        MedicalReport report = reports.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Report not found"
                        )
                );

        if (report.department == null ||
                !canManageDepartment(
                        currentStaff.user.role,
                        report.department
                )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this report"
            );
        }

        if (report.status ==
                MedicalReport.Status.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Report is already completed"
            );
        }

        report.status = MedicalReport.Status.COMPLETED;
        report.completedAt = LocalDateTime.now();

        return toView(reports.save(report));
    }

    // Find a patient using their database ID
    private Patient findPatient(Long patientId) {
        return patients.findById(patientId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );
    }

    // Get the active staff profile from the JWT
    private Staff getActiveStaff(Jwt jwt) {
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

        return staff.findByUserId(userId)
                .filter(profile -> profile.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );
    }

    // Check department access using the staff role
    private boolean canManageDepartment(
            User.Role role,
            MedicalReport.Department department
    ) {
        if (role == User.Role.ADMIN) {
            return true;
        }

        return switch (department) {
            case LAB -> role == User.Role.LAB;
            case XRAY -> role == User.Role.XRAY;
            case SCAN -> role == User.Role.SCAN;
            case CONSULTATION -> role == User.Role.DOCTOR;
        };
    }

    // Convert a report entity into an API response
    private ReportView toView(MedicalReport report) {
        return new ReportView(
                report.id,
                report.patient.id,
                report.title,
                report.summary,
                report.department == null
                        ? null : report.department.name(),
                report.status.name(),
                report.createdAt,
                report.completedAt
        );
    }
}
