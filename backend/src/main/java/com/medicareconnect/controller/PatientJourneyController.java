package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
public class PatientJourneyController {

    private final PatientJourneyRepository journeys;
    private final PatientQrRepository qrCodes;
    private final StaffRepository staff;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;

    private static final List<PatientJourney.Status> ACTIVE_STATUSES =
            List.of(
                    PatientJourney.Status.CHECKED_IN,
                    PatientJourney.Status.IN_PROGRESS
            );

    public PatientJourneyController(
            PatientJourneyRepository journeys,
            PatientQrRepository qrCodes,
            StaffRepository staff,
            PatientRepository patients,
            AppointmentRepository appointments
    ) {
        this.journeys = journeys;
        this.qrCodes = qrCodes;
        this.staff = staff;
        this.patients = patients;
        this.appointments = appointments;
    }

    public record CheckInRequest(
            @NotBlank String qrToken,
            @NotNull PatientJourney.Department department,
            @Size(max = 500) String notes
    ) {}

    public record UpdateStatusRequest(
            @NotNull PatientJourney.Status status
    ) {}

    public record JourneyResponse(
            Long id,
            Long patientId,
            String patientName,
            String department,
            String status,
            Long staffId,
            LocalDateTime checkedInAt,
            LocalDateTime completedAt,
            String notes
    ) {}

    // Record a department visit using the patient's QR
    @PostMapping("/api/staff/journey/check-in")
    @Transactional
    public ResponseEntity<JourneyResponse> checkIn(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CheckInRequest request
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        PatientQr qr = qrCodes.findByQrToken(
                request.qrToken().trim()
        ).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "QR token not recognized"
                )
        );

        if (qr.patient == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Patient not found"
            );
        }

        if (!canAccessDepartment(
                currentStaff.user.role,
                request.department()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this department"
            );
        }

        if (request.department() == PatientJourney.Department.RECEPTION) {
            LocalDate today = LocalDate.now();
            appointments
                    .findFirstByPatientIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThanAndStatusInOrderByAppointmentTimeAsc(
                            qr.patient.id,
                            today.atStartOfDay(),
                            today.plusDays(1).atStartOfDay(),
                            List.of(
                                    Appointment.Status.BOOKED,
                                    Appointment.Status.CONFIRMED,
                                    Appointment.Status.CHECKED_IN
                            )
                    )
                    .ifPresent(appointment -> {
                        if (appointment.status != Appointment.Status.CHECKED_IN) {
                            appointment.status = Appointment.Status.CHECKED_IN;
                            appointments.save(appointment);
                        }
                    });
        }

        PatientJourney journey = new PatientJourney();

        journey.patient = qr.patient;
        journey.staff = currentStaff;
        journey.department = request.department();
        journey.status = PatientJourney.Status.CHECKED_IN;
        journey.notes = request.notes();

        journeys.save(journey);

        return ResponseEntity.status(
                HttpStatus.CREATED
        ).body(toResponse(journey));
    }

    // Get journey history for an identified patient
    @GetMapping("/api/staff/journey/patient/{patientId}")
    @Transactional(readOnly = true)
    public List<JourneyResponse> patientJourney(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long patientId
    ) {
        getActiveStaff(jwt);

        if (!patients.existsById(patientId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Patient not found"
            );
        }

        return journeys
                .findByPatientIdOrderByCheckedInAtDescIdDesc(
                        patientId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get active patient visits for department / queue
    @GetMapping("/api/staff/journey/active")
    @Transactional(readOnly = true)
    public List<JourneyResponse> activeVisits(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) PatientJourney.Department department
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        if (department != null) {
            if (!canAccessDepartment(
                    currentStaff.user.role,
                    department
            )) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Not authorized for this department"
                );
            }

            return journeys
                    .findByDepartmentAndStatusInOrderByCheckedInAtAscIdAsc(
                            department,
                            ACTIVE_STATUSES
                    )
                    .stream()
                    .map(this::toResponse)
                    .toList();
        }

        if (currentStaff.user.role == User.Role.ADMIN) {
            return journeys.findAllByOrderByCheckedInAtDesc()
                    .stream()
                    .filter(j -> ACTIVE_STATUSES.contains(j.status))
                    .map(this::toResponse)
                    .toList();
        }

        PatientJourney.Department dept = switch (currentStaff.user.role) {
            case RECEPTIONIST -> PatientJourney.Department.RECEPTION;
            case DOCTOR -> PatientJourney.Department.CONSULTATION;
            case LAB -> PatientJourney.Department.LAB;
            case XRAY -> PatientJourney.Department.XRAY;
            case SCAN -> PatientJourney.Department.SCAN;
            case PHARMACIST -> PatientJourney.Department.PHARMACY;
            default -> null;
        };

        if (dept == null) {
            return List.of();
        }

        return journeys
                .findByDepartmentAndStatusInOrderByCheckedInAtAscIdAsc(
                        dept,
                        ACTIVE_STATUSES
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Patients can view their own journey
    @GetMapping("/api/patients/journey/me")
    @Transactional(readOnly = true)
    public List<JourneyResponse> myJourney(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = getUserId(jwt);

        Patient patient = patients.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient profile not found"
                        )
                );

        return journeys
                .findByPatientIdOrderByCheckedInAtDescIdDesc(
                        patient.id
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Update the status of a department visit
    @PatchMapping("/api/staff/journey/{id}/status")
    @Transactional
    public JourneyResponse updateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request
    ) {
        Staff currentStaff = getActiveStaff(jwt);

        PatientJourney journey = journeys.findWithPatientDetailsById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Journey record not found"
                        )
                );

        if (!canAccessDepartment(
                currentStaff.user.role,
                journey.department
        )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this department"
            );
        }

        if (journey.status ==
                PatientJourney.Status.COMPLETED ||
                journey.status ==
                PatientJourney.Status.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Journey record is already closed"
            );
        }

        PatientJourney.Status newStatus = request.status();

        boolean validTransition =
                journey.status == PatientJourney.Status.CHECKED_IN
                        ? newStatus == PatientJourney.Status.IN_PROGRESS
                                || newStatus == PatientJourney.Status.CANCELLED
                        : newStatus == PatientJourney.Status.COMPLETED
                                || newStatus == PatientJourney.Status.CANCELLED;

        if (!validTransition) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid journey status transition"
            );
        }

        journey.status = newStatus;

        if (newStatus == PatientJourney.Status.COMPLETED ||
                newStatus == PatientJourney.Status.CANCELLED) {
            journey.completedAt = LocalDateTime.now();
        }

        return toResponse(journeys.save(journey));
    }

    // Check that the authenticated staff account is active
    private Staff getActiveStaff(Jwt jwt) {
        Long userId = getUserId(jwt);

        return staff.findByUserId(userId)
                .filter(profile -> profile.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );
    }

    private Long getUserId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        try {
            return Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid token subject"
            );
        }
    }

    // Match staff roles with permitted departments
    private boolean canAccessDepartment(
            User.Role role,
            PatientJourney.Department department
    ) {
        if (role == User.Role.ADMIN) {
            return true;
        }

        return switch (department) {
            case RECEPTION ->
                    role == User.Role.RECEPTIONIST;
            case CONSULTATION ->
                    role == User.Role.DOCTOR;
            case LAB ->
                    role == User.Role.LAB;
            case XRAY ->
                    role == User.Role.XRAY;
            case SCAN ->
                    role == User.Role.SCAN;
            case PHARMACY ->
                    role == User.Role.PHARMACIST;
        };
    }

    private JourneyResponse toResponse(
            PatientJourney journey
    ) {
        return new JourneyResponse(
                journey.id,
                journey.patient.id,
                journey.patient.user.fullName,
                journey.department.name(),
                journey.status.name(),
                journey.staff.id,
                journey.checkedInAt,
                journey.completedAt,
                journey.notes
        );
    }
}
