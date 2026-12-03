package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;
import com.medicareconnect.service.DoctorAvailability;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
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

    public record AvailableSlot(String time) {}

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
            Integer lastCompletedChannel,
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

    @GetMapping("/doctors/{doctorId}/availability")
    @Transactional(readOnly = true)
    public List<AvailableSlot> availableSlots(
            @PathVariable Long doctorId,
            @RequestParam LocalDate date
    ) {
        if (date.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Availability date must be today or later"
            );
        }

        Doctor doctor = doctors.findById(doctorId)
                .filter(d -> d.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found or inactive"
                ));

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = start.plusDays(1);
        Set<LocalTime> bookedTimes = appointments
                .findByDoctorIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThan(
                        doctorId,
                        start,
                        end
                )
                .stream()
                .filter(appointment -> appointment.status != Appointment.Status.CANCELLED)
                .map(appointment -> appointment.appointmentTime.toLocalTime())
                .collect(java.util.stream.Collectors.toSet());

        return DoctorAvailability.availableSlots(doctor, date, bookedTimes)
                .stream()
                .map(slot -> new AvailableSlot(slot.toString()))
                .toList();
    }

    // Book a new appointment
    @PostMapping
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ResponseEntity<AppointmentView> bookAppointment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody Booking request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        Patient patient = patients.findByUserIdForUpdate(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );

        Doctor doctor = doctors.findByIdForUpdate(request.doctorId())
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

        LocalDate apptDate = request.appointmentTime().toLocalDate();
        LocalDateTime dayStart = apptDate.atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);
        if (appointments.countNonCancelledPatientAppointmentsOnDate(
                patient.id,
                dayStart,
                dayEnd,
                null,
                Appointment.Status.CANCELLED
        ) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You already have an appointment on this date. Only one appointment can be booked per day."
            );
        }

        DoctorAvailability.ensureAvailable(doctor, request.appointmentTime());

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
        Patient patient = patients.findByUserIdForUpdate(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );

        if (!appointment.patient.id.equals(patient.id)) {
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
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AppointmentView rescheduleAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody RescheduleRequest request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());
        Patient patient = patients.findByUserIdForUpdate(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );

        Long doctorId = appointments.findDoctorIdById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        Doctor doctor = doctors.findByIdForUpdate(doctorId)
                .filter(d -> d.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Doctor not found or inactive"
                        )
                );

        Appointment appointment = appointments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        if (!appointment.patient.id.equals(patient.id)) {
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
        DoctorAvailability.ensureAvailable(doctor, request.appointmentTime());

        LocalDate apptDate = request.appointmentTime().toLocalDate();
        LocalDateTime dayStart = apptDate.atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);
        if (appointments.countNonCancelledPatientAppointmentsOnDate(
                patient.id,
                dayStart,
                dayEnd,
                appointment.id,
                Appointment.Status.CANCELLED
        ) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You already have another appointment on this date. Only one appointment can be booked per day."
            );
        }

        boolean slotTaken = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        doctor.id,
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
        long count = appointments.countByDoctorIdAndAppointmentTimeBetween(
                doctor.id,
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
                : 0;
        LocalDate appointmentDate = appointment.appointmentTime.toLocalDate();
        List<Appointment> sameDayAppointments =
                appointments
                        .findByDoctorIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThanOrderByChannelNumberAsc(
                                appointment.doctor.id,
                                appointmentDate.atStartOfDay(),
                                appointmentDate.plusDays(1).atStartOfDay()
                        );
        int lastCompletedChannel = sameDayAppointments.stream()
                .filter(item -> item.status == Appointment.Status.COMPLETED)
                .mapToInt(item -> item.channelNumber != null ? item.channelNumber : 0)
                .max()
                .orElse(0);

        int ahead = 0;
        String summary;
        if (appointment.status == Appointment.Status.CANCELLED) {
            summary = "This appointment was cancelled.";
        } else if (appointment.status == Appointment.Status.COMPLETED) {
            summary = "Your appointment is complete.";
        } else if (appointment.status != Appointment.Status.CHECKED_IN) {
            summary = appointmentDate.isAfter(LocalDate.now())
                    ? "Queue status will be available on the appointment date. " +
                            "Check in at reception to join the queue."
                    : "Check in at reception to join the consultation queue.";
        } else {
            ahead = (int) sameDayAppointments.stream()
                    .filter(item -> item.status == Appointment.Status.CHECKED_IN)
                    .filter(item -> item.channelNumber != null &&
                            item.channelNumber < yourChannel)
                    .count();
            summary = ahead == 0
                    ? "You are next in the queue. Please wait for staff to call your channel."
                    : ahead + " checked-in patient"
                            + (ahead > 1 ? "s" : "")
                            + " ahead of you.";
        }

        return new ChannelStatusView(
                appointment.id,
                appointment.doctor.id,
                appointment.doctor.name,
                yourChannel,
                lastCompletedChannel,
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
        Doctor doc;
        if (doctorId != null) {
            doc = doctors.findById(doctorId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Doctor not found"
                    ));
        } else {
            doc = doctors.findByActiveTrue()
                    .stream()
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "No active doctor found"
                    ));
        }

        LocalDate today = LocalDate.now();
        List<Appointment> todayAppointments =
                appointments
                        .findByDoctorIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThanOrderByChannelNumberAsc(
                                doc.id,
                                today.atStartOfDay(),
                                today.plusDays(1).atStartOfDay()
                        );
        int totalBookedToday = (int) todayAppointments.stream()
                .filter(item -> item.status != Appointment.Status.CANCELLED)
                .count();
        int lastCompletedChannel = todayAppointments.stream()
                .filter(item -> item.status == Appointment.Status.COMPLETED)
                .mapToInt(item -> item.channelNumber != null ? item.channelNumber : 0)
                .max()
                .orElse(0);
        int patientsWaiting = (int) todayAppointments.stream()
                .filter(item -> item.status == Appointment.Status.CHECKED_IN)
                .count();
        String status = patientsWaiting > 0
                ? "ACTIVE"
                : totalBookedToday > 0
                        ? "WAITING_FOR_CHECK_IN"
                        : "NO_APPOINTMENTS";

        return Map.of(
                "doctorName", doc.name,
                "room", doc.room == null ? "" : doc.room,
                "lastCompletedChannel", lastCompletedChannel,
                "totalBookedToday", totalBookedToday,
                "patientsWaiting", patientsWaiting,
                "status", status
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
