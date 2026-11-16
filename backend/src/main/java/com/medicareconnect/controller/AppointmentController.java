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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final PaymentRepository payments;
    private final AuditLogService auditLogService;

    public AppointmentController(
            AppointmentRepository appointments,
            PatientRepository patients,
            DoctorRepository doctors,
            PaymentRepository payments,
            AuditLogService auditLogService
    ) {
        this.appointments = appointments;
        this.patients = patients;
        this.doctors = doctors;
        this.payments = payments;
        this.auditLogService = auditLogService;
    }

    public record Booking(
            @NotNull Long doctorId,
            @NotNull LocalDateTime appointmentTime,
            @NotBlank String service,
            String notes
    ) {}

    public record RescheduleRequest(
            @NotNull LocalDateTime appointmentTime
    ) {}

    public record AppointmentView(
            Long id,
            Long patientId,
            String patientName,
            Long doctorId,
            String doctorName,
            LocalDateTime appointmentTime,
            String service,
            Integer channelNumber,
            String status,
            String notes
    ) {}

    public record ChannelStatusView(
            Long appointmentId,
            Long doctorId,
            String doctorName,
            Integer yourChannel,
            Integer nowCalling,
            int patientsAhead,
            String statusSummary
    ) {}

    // Get logged-in patient's appointments
    @GetMapping("/me")
    @Transactional(readOnly = true)
    public List<AppointmentView> myAppointments(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        return appointments
                .findByPatientUserIdOrderByAppointmentTimeDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    // Book a new appointment
    @PostMapping
    @Transactional
    public ResponseEntity<AppointmentView> bookAppointment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody Booking request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        Patient patient = patients.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );

        Doctor doctor = doctors.findById(request.doctorId())
                .filter(d -> d.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Doctor not found or inactive"
                        )
                );

        if (!request.appointmentTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment time must be in the future"
            );
        }

        boolean slotTaken = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        doctor.id,
                        request.appointmentTime(),
                        Appointment.Status.CANCELLED
                );

        if (slotTaken) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot unavailable at the requested time"
            );
        }

        // Calculate channel number for doctor on that day
        LocalDate apptDate = request.appointmentTime().toLocalDate();
        LocalDateTime dayStart = apptDate.atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);

        long count = appointments.countByDoctorIdAndAppointmentTimeBetween(
                doctor.id,
                dayStart,
                dayEnd
        );

        int channelNumber = (int) (count + 1);

        Appointment appointment = new Appointment();
        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime = request.appointmentTime();
        appointment.service = request.service();
        appointment.channelNumber = channelNumber;
        appointment.notes = request.notes();
        appointment.status = Appointment.Status.BOOKED;

        appointments.save(appointment);

        // Auto-create pending consultation payment
        Payment payment = new Payment();
        payment.patient = patient;
        payment.appointment = appointment;
        payment.amount = doctor.consultationFee != null
                ? doctor.consultationFee
                : new BigDecimal("2500.00");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payment.createdAt = LocalDateTime.now();

        payments.save(payment);

        auditLogService.logWithStatus(
                "BOOK",
                "APPOINTMENT",
                appointment.id,
                "Booked appointment #" + appointment.id
                        + " for patient " + patient.patientId
                        + " with Dr. " + doctor.name
                        + " (Channel #" + channelNumber + ")",
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toView(appointment));
    }

    // Cancel logged-in patient's appointment
    @PatchMapping("/{id}/cancel")
    @Transactional
    public AppointmentView cancelAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Appointment appointment = appointments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        Long userId = Long.valueOf(jwt.getSubject());

        if (!appointment.patient.user.id.equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not your appointment"
            );
        }

        if (appointment.status != Appointment.Status.BOOKED &&
                appointment.status != Appointment.Status.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be cancelled (current status: "
                            + appointment.status + ")"
            );
        }

        appointment.status = Appointment.Status.CANCELLED;
        appointments.save(appointment);

        auditLogService.logWithStatus(
                "CANCEL",
                "APPOINTMENT",
                appointment.id,
                "Cancelled appointment #" + appointment.id,
                "SUCCESS"
        );

        return toView(appointment);
    }

    // Reschedule logged-in patient's appointment
    @PatchMapping("/{id}/reschedule")
    @Transactional
    public AppointmentView rescheduleAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody RescheduleRequest request
    ) {
        Appointment appointment = appointments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        Long userId = Long.valueOf(jwt.getSubject());

        if (!appointment.patient.user.id.equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not your appointment"
            );
        }

        if (appointment.status != Appointment.Status.BOOKED &&
                appointment.status != Appointment.Status.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be rescheduled"
            );
        }

        if (!request.appointmentTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
            );
        }

        boolean slotTaken = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        appointment.doctor.id,
                        request.appointmentTime(),
                        Appointment.Status.CANCELLED
                );

        if (slotTaken &&
                !appointment.appointmentTime.equals(
                        request.appointmentTime()
                )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot unavailable at the requested time"
            );
        }

        // Recalculate channel number for new date
        LocalDate apptDate = request.appointmentTime().toLocalDate();
        LocalDateTime dayStart = apptDate.atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);

        long count = appointments.countByDoctorIdAndAppointmentTimeBetween(
                appointment.doctor.id,
                dayStart,
                dayEnd
        );

        appointment.channelNumber = (int) (count + 1);
        appointment.appointmentTime = request.appointmentTime();
        appointment.status = Appointment.Status.BOOKED;

        appointments.save(appointment);

        auditLogService.logWithStatus(
                "RESCHEDULE",
                "APPOINTMENT",
                appointment.id,
                "Rescheduled appointment #" + appointment.id
                        + " to " + request.appointmentTime(),
                "SUCCESS"
        );

        return toView(appointment);
    }

    // Get channel status for specific appointment
    @GetMapping("/{id}/channel")
    @Transactional(readOnly = true)
    public ChannelStatusView getChannelStatus(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Appointment appointment = appointments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        // Verify appointment belongs to logged-in patient
        Long userId = Long.valueOf(jwt.getSubject());

        if (!appointment.patient.user.id.equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not your appointment"
            );
        }

        int yourChannel = appointment.channelNumber != null
                ? appointment.channelNumber
                : 1;

        // Simulated queue calculation
        int nowCalling = Math.max(
                1,
                yourChannel > 3 ? yourChannel - 3 : 1
        );

        int ahead = Math.max(0, yourChannel - nowCalling);

        String summary = ahead == 0
                ? "Your channel number is now being called! Please proceed to "
                        + appointment.doctor.room
                : ahead + " patient"
                        + (ahead > 1 ? "s" : "")
                        + " ahead of you. Estimated wait: "
                        + (ahead * 15) + " mins";

        return new ChannelStatusView(
                appointment.id,
                appointment.doctor.id,
                appointment.doctor.name,
                yourChannel,
                nowCalling,
                ahead,
                summary
        );
    }

    // General channel status for patient dashboard
    @GetMapping("/channel-status")
    @Transactional(readOnly = true)
    public Map<String, Object> getGeneralChannelStatus(
            @RequestParam(required = false) Long doctorId
    ) {
        Doctor doc = null;

        if (doctorId != null) {
            doc = doctors.findById(doctorId).orElse(null);
        }

        if (doc == null) {
            doc = doctors.findByActiveTrue()
                    .stream()
                    .findFirst()
                    .orElse(null);
        }

        String doctorName = doc != null
                ? doc.name
                : "Dr. Ayesha Fernando";

        String room = doc != null
                ? doc.room
                : "Room 04";

        // Simulated dashboard data
        return Map.of(
                "doctorName", doctorName,
                "room", room,
                "nowCalling", 7,
                "totalBookedToday", 18,
                "estimatedWaitMins", 20,
                "status", "ACTIVE"
        );
    }

    // Convert appointment entity to API response
    private AppointmentView toView(Appointment appointment) {
        return new AppointmentView(
                appointment.id,
                appointment.patient.id,
                appointment.patient.user.fullName,
                appointment.doctor.id,
                appointment.doctor.name,
                appointment.appointmentTime,
                appointment.service,
                appointment.channelNumber != null
                        ? appointment.channelNumber
                        : 1,
                appointment.status.name(),
                appointment.notes
        );
    }
}
