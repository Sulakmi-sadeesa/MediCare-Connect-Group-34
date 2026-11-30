package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@RestController
public class DiagnosticRequestController {

    private final DiagnosticRequestRepository requests;
    private final PatientRepository patients;
    private final StaffRepository staff;
    private final MedicalReportRepository reports;
    private final AuditLogService auditLogService;

    public DiagnosticRequestController(
            DiagnosticRequestRepository requests,
            PatientRepository patients,
            StaffRepository staff,
            MedicalReportRepository reports,
            AuditLogService auditLogService
    ) {
        this.requests = requests;
        this.patients = patients;
        this.staff = staff;
        this.reports = reports;
        this.auditLogService = auditLogService;
    }

    public record PatientLookupView(
            Long id,
            String patientCode,
            String fullName
    ) {}

    public record CreateRequest(
            @NotNull @Positive Long patientId,
            @NotBlank @Size(max = 255) String testName,
            @NotNull MedicalReport.Department department,
            @Size(max = 4000) String clinicalNotes
    ) {}

    public record ResultRequest(
            @NotBlank @Size(max = 4000) String resultSummary
    ) {}

    public record RequestView(
            Long id,
            Long patientId,
            String patientCode,
            String patientName,
            String testName,
            String clinicalNotes,
            String resultSummary,
            String department,
            String status,
            LocalDateTime requestedAt,
            LocalDateTime completedAt,
            Long resultReportId,
            boolean hasFile
    ) {}

    @GetMapping("/api/clinical/patients/lookup")
    @Transactional(readOnly = true)
    public PatientLookupView lookupPatient(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam @NotBlank String patientCode
    ) {
        requireDoctorOrAdmin(jwt);
        if (patientCode.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Patient ID is required"
            );
        }
        Patient patient = patients.findByPatientIdIgnoreCase(
                        patientCode.trim()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));
        return new PatientLookupView(
                patient.id,
                patient.patientId,
                patient.user.fullName
        );
    }

    @PostMapping("/api/clinical/test-requests")
    @Transactional
    public ResponseEntity<RequestView> createRequest(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateRequest request
    ) {
        Staff requester = requireDoctorOrAdmin(jwt);
        if (!isDiagnosticDepartment(request.department())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A diagnostic department is required"
            );
        }

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        MedicalReport resultReport = new MedicalReport();
        resultReport.patient = patient;
        resultReport.createdBy = requester;
        resultReport.title = request.testName().trim();
        resultReport.summary = request.clinicalNotes() == null
                ? null
                : request.clinicalNotes().trim();
        resultReport.department = request.department();
        resultReport.status = MedicalReport.Status.DRAFT;
        reports.saveAndFlush(resultReport);

        DiagnosticRequest diagnosticRequest = new DiagnosticRequest();
        diagnosticRequest.patient = patient;
        diagnosticRequest.requestedBy = requester;
        diagnosticRequest.department = request.department();
        diagnosticRequest.testName = request.testName().trim();
        diagnosticRequest.clinicalNotes = request.clinicalNotes() == null
                ? null
                : request.clinicalNotes().trim();
        diagnosticRequest.requestedAt = LocalDateTime.now();
        diagnosticRequest.resultReport = resultReport;
        requests.saveAndFlush(diagnosticRequest);

        auditLogService.log(
                "REQUEST",
                "DIAGNOSTIC_REQUEST",
                diagnosticRequest.id,
                "Doctor requested a " + request.department() + " investigation"
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toView(diagnosticRequest));
    }

    @GetMapping("/api/department/test-requests")
    @Transactional(readOnly = true)
    public List<RequestView> listDepartmentRequests(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam MedicalReport.Department department
    ) {
        Staff currentStaff = requireActiveStaff(jwt);
        requireDepartmentAccess(currentStaff.user.role, department);
        return requests.findByDepartmentOrderByRequestedAtAsc(department)
                .stream()
                .map(this::toView)
                .toList();
    }

    @GetMapping("/api/department/test-requests/{id}")
    @Transactional(readOnly = true)
    public RequestView getDepartmentRequest(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Staff currentStaff = requireActiveStaff(jwt);
        DiagnosticRequest request = requests.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Diagnostic request not found"
                ));
        requireDepartmentAccess(
                currentStaff.user.role,
                request.department
        );
        return toView(request);
    }

    @PatchMapping("/api/department/test-requests/{id}/complete")
    @Transactional
    public RequestView completeRequest(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody ResultRequest result
    ) {
        Staff currentStaff = requireActiveStaff(jwt);
        DiagnosticRequest request = requests.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Diagnostic request not found"
                ));
        requireDepartmentAccess(
                currentStaff.user.role,
                request.department
        );
        if (request.status == DiagnosticRequest.Status.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Diagnostic request is already completed"
            );
        }

        LocalDateTime completedAt = LocalDateTime.now();
        MedicalReport report = request.resultReport;
        report.summary = result.resultSummary().trim();
        report.status = MedicalReport.Status.COMPLETED;
        report.completedAt = completedAt;
        reports.saveAndFlush(report);

        request.resultSummary = result.resultSummary().trim();
        request.status = DiagnosticRequest.Status.COMPLETED;
        request.completedAt = completedAt;
        requests.saveAndFlush(request);

        auditLogService.log(
                "COMPLETE",
                "DIAGNOSTIC_REQUEST",
                request.id,
                "Diagnostic request completed by department staff"
        );
        return toView(request);
    }

    private Staff requireDoctorOrAdmin(Jwt jwt) {
        Staff currentStaff = requireActiveStaff(jwt);
        if (currentStaff.user.role != User.Role.DOCTOR &&
                currentStaff.user.role != User.Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor or administrator access required"
            );
        }
        return currentStaff;
    }

    private Staff requireActiveStaff(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        Long userId;
        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid token"
            );
        }

        return staff.findByUserId(userId)
                .filter(profile -> profile.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Active staff account required"
                ));
    }

    private void requireDepartmentAccess(
            User.Role role,
            MedicalReport.Department department
    ) {
        boolean allowed = switch (department) {
            case LAB -> role == User.Role.LAB;
            case XRAY -> role == User.Role.XRAY;
            case SCAN -> role == User.Role.SCAN;
            case CONSULTATION -> false;
        };
        if (role != User.Role.ADMIN && !allowed) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this department"
            );
        }
    }

    private boolean isDiagnosticDepartment(
            MedicalReport.Department department
    ) {
        return department == MedicalReport.Department.LAB ||
                department == MedicalReport.Department.XRAY ||
                department == MedicalReport.Department.SCAN;
    }

    private RequestView toView(DiagnosticRequest request) {
        return new RequestView(
                request.id,
                request.patient.id,
                request.patient.patientId,
                request.patient.user.fullName,
                request.testName,
                request.clinicalNotes,
                request.resultSummary,
                request.department.name(),
                request.status.name(),
                request.requestedAt,
                request.completedAt,
                request.resultReport.id,
                request.resultReport.storedFileName != null &&
                        !request.resultReport.storedFileName.isBlank()
        );
    }
}
