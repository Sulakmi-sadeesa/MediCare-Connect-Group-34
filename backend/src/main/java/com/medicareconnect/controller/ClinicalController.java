// Provides doctor clinical management endpoints: viewing patient profiles, complete medical history, diagnostic reports, issued prescriptions, and updating consultation notes.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/clinical")
public class ClinicalController {

    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final PrescriptionRepository prescriptions;
    private final MedicalReportRepository reports;
    private final PatientJourneyRepository journeys;
    private final StaffRepository staff;
    private final AuditLogService auditLogService;

    public ClinicalController(
            PatientRepository patients,
            DoctorRepository doctors,
            AppointmentRepository appointments,
            PrescriptionRepository prescriptions,
            MedicalReportRepository reports,
            PatientJourneyRepository journeys,
            StaffRepository staff,
            AuditLogService auditLogService
    ) {
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.prescriptions = prescriptions;
        this.reports = reports;
        this.journeys = journeys;
        this.staff = staff;
        this.auditLogService = auditLogService;
    }

    public record ConsultationRecordRequest(
            @NotNull Long patientId,
            Long appointmentId,
            @NotBlank String diagnosis,
            @NotBlank String clinicalNotes,
            String recommendations
    ) {}

    @GetMapping("/health")
    public Map<String, String> clinicalHealth() {
        return Map.of(
                "service", "clinical",
                "status", "UP"
        );
    }

    // FR14: Doctor views patient information
    @GetMapping("/patients/{patientId}")
    @Transactional(readOnly = true)
    public Map<String, Object> getPatientClinicalProfile(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        requireDoctorOrAdmin(jwt);

        Patient patient = patients.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", patient.id);
        result.put("patientId", patient.patientId);
        result.put("fullName", patient.user.fullName);
        result.put("email", patient.user.email);
        result.put("phone", patient.user.phone);
        result.put("dateOfBirth", patient.dateOfBirth);
        result.put("gender", patient.gender);
        result.put("address", patient.address);
        result.put("bloodGroup", patient.bloodGroup);
        result.put("allergies", patient.allergies);

        return result;
    }

    // FR15: Doctor views complete medical history
    @GetMapping("/patients/{patientId}/history")
    @Transactional(readOnly = true)
    public Map<String, Object> getPatientMedicalHistory(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        requireDoctorOrAdmin(jwt);

        Patient patient = patients.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        List<Prescription> patientPrescriptions = prescriptions.findByPatientIdOrderByCreatedAtDesc(patientId);
        List<MedicalReport> patientReports = reports.findByPatientIdOrderByCreatedAtDesc(patientId);
        List<Appointment> patientAppointments = appointments.findByPatientIdOrderByAppointmentTimeDesc(patientId);
        List<PatientJourney> patientJourneys = journeys.findByPatientIdOrderByCheckedInAtDescIdDesc(patientId);

        Map<String, Object> history = new LinkedHashMap<>();
        history.put("patientId", patient.patientId);
        history.put("fullName", patient.user.fullName);
        history.put("bloodGroup", patient.bloodGroup);
        history.put("allergies", patient.allergies);
        history.put("appointments", patientAppointments.stream().map(a -> Map.of(
                "id", a.id,
                "doctor", a.doctor.name,
                "time", a.appointmentTime,
                "status", a.status.name(),
                "service", a.service
        )).toList());
        history.put("prescriptions", patientPrescriptions.stream().map(p -> Map.of(
                "id", p.id,
                "doctor", p.doctor.name,
                "date", p.createdAt,
                "instructions", p.instructions != null ? p.instructions : "",
                "medicines", p.medicines
        )).toList());
        history.put("reports", patientReports.stream().map(r -> Map.of(
                "id", r.id,
                "title", r.title,
                "summary", r.summary != null ? r.summary : "",
                "department", r.department != null ? r.department.name() : "",
                "status", r.status.name(),
                "date", r.createdAt,
                "hasFile", r.storedFileName != null && !r.storedFileName.isBlank()
        )).toList());
        history.put("journeyVisits", patientJourneys.stream().map(j -> Map.of(
                "id", j.id,
                "department", j.department.name(),
                "status", j.status.name(),
                "checkedInAt", j.checkedInAt,
                "completedAt", j.completedAt != null ? j.completedAt.toString() : "",
                "notes", j.notes != null ? j.notes : ""
        )).toList());

        return history;
    }

    // FR16: Doctor views diagnostic reports for patient
    @GetMapping("/reports/patient/{patientId}")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPatientReports(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        requireDoctorOrAdmin(jwt);

        return reports.findByPatientIdOrderByCreatedAtDesc(patientId)
                .stream()
                .map(r -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("id", r.id);
                    map.put("patientId", r.patient.id);
                    map.put("title", r.title);
                    map.put("summary", r.summary);
                    map.put("department", r.department != null ? r.department.name() : "");
                    map.put("status", r.status.name());
                    map.put("createdAt", r.createdAt);
                    map.put("completedAt", r.completedAt);
                    map.put("hasFile", r.storedFileName != null && !r.storedFileName.isBlank());
                    return map;
                })
                .toList();
    }

    // Doctor views prescriptions for patient
    @GetMapping("/prescriptions/patient/{patientId}")
    @Transactional(readOnly = true)
    public List<Prescription> getPatientPrescriptions(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        requireDoctorOrAdmin(jwt);
        return prescriptions.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    // Doctor views their assigned appointments
    @GetMapping("/appointments")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDoctorAppointments(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());
        Doctor doc = doctors.findByUserId(userId).orElse(null);

        List<Appointment> list;
        if (doc != null) {
            list = appointments.findByDoctorIdOrderByAppointmentTimeAsc(doc.id);
        } else {
            list = appointments.findAllByOrderByAppointmentTimeDesc();
        }

        return list.stream().map(a -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", a.id);
            map.put("patientId", a.patient.id);
            map.put("patientCode", a.patient.patientId);
            map.put("patientName", a.patient.user.fullName);
            map.put("appointmentTime", a.appointmentTime);
            map.put("channelNumber", a.channelNumber != null ? a.channelNumber : 1);
            map.put("status", a.status.name());
            map.put("service", a.service);
            map.put("notes", a.notes);
            return map;
        }).toList();
    }

    // FR18: Doctor updates medical records / records consultation notes
    @PostMapping("/consultations")
    @Transactional
    public ResponseEntity<?> recordConsultation(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ConsultationRecordRequest request
    ) {
        Staff docStaff = requireDoctorOrAdmin(jwt);

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        // Save consultation note as a COMPLETED consultation report
        MedicalReport consultationReport = new MedicalReport();
        consultationReport.patient = patient;
        consultationReport.createdBy = docStaff;
        consultationReport.title = "Consultation: " + request.diagnosis().trim();
        consultationReport.summary = "Clinical Notes: " + request.clinicalNotes() +
                (request.recommendations() != null ? "\nRecommendations: " + request.recommendations() : "");
        consultationReport.department = MedicalReport.Department.CONSULTATION;
        consultationReport.status = MedicalReport.Status.COMPLETED;
        consultationReport.completedAt = LocalDateTime.now();

        reports.save(consultationReport);

        // Update appointment status to COMPLETED if provided
        if (request.appointmentId() != null) {
            appointments.findById(request.appointmentId()).ifPresent(appt -> {
                appt.status = Appointment.Status.COMPLETED;
                appointments.save(appt);
            });
        }

        auditLogService.logWithStatus(
                "CONSULTATION",
                "CLINICAL",
                consultationReport.id,
                "Consultation recorded for patient " + patient.patientId + ": " + request.diagnosis(),
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "reportId", consultationReport.id,
                "patientId", patient.id,
                "message", "Consultation record saved successfully"
        ));
    }

    private Staff requireDoctorOrAdmin(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login required");
        }
        Long userId = Long.valueOf(jwt.getSubject());
        Staff s = staff.findByUserId(userId)
                .filter(st -> st.active)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Active staff profile required"));

        if (s.user.role != User.Role.DOCTOR && s.user.role != User.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Doctor or administrator access required");
        }
        return s;
    }
}
