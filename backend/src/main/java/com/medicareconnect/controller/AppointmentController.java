// Appointment management, including booking, retrieving, and cancelling appointments, with authentication and authorization checks.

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

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public AppointmentController(
            AppointmentRepository appointments,
            PatientRepository patients,
            DoctorRepository doctors
    ) {
        this.appointments = appointments;
        this.patients = patients;
        this.doctors = doctors;
    }

    public record Booking(
            @NotNull Long doctorId,
            @NotNull LocalDateTime appointmentTime,
            @NotBlank String service
    ) {}

    public record RescheduleRequest(
            @NotNull LocalDateTime appointmentTime
    ) {}

    public record AppointmentView(
            Long id,
            Long patientId,
            Long doctorId,
            String doctorName,
            LocalDateTime appointmentTime,
            String service,
            String status
    ) {}

    // Get the logged-in patient's appointments
    @GetMapping("/me")
    public List<AppointmentView> myAppointments(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        return appointments
                .findByPatientUserIdOrderByAppointmentTimeDesc(
                        userId
                )
                .stream()
                .map(this::toView)
                .toList();
    }

    // Book a new appointment
    @PostMapping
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

        Doctor doctor = doctors.findById(
                request.doctorId()
        ).filter(d -> d.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Doctor not found"
                        )
                );

        if (!request.appointmentTime()
                .isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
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
                    "Appointment slot unavailable"
            );
        }

        Appointment appointment = new Appointment();

        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime =
                request.appointmentTime();
        appointment.service = request.service();
        appointment.status = Appointment.Status.BOOKED;

        appointments.save(appointment);

        return ResponseEntity.status(
                HttpStatus.CREATED
        ).body(toView(appointment));
    }

    // Cancel the logged-in patient's appointment
    @PatchMapping("/{id}/cancel")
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
                    "Appointment cannot be cancelled"
            );
        }

        appointment.status = Appointment.Status.CANCELLED;

        return toView(appointments.save(appointment));
    }

    // Reschedule the logged-in patient's appointment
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

        if (!request.appointmentTime()
                .isAfter(LocalDateTime.now())) {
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
                    "Appointment slot unavailable"
            );
        }

        appointment.appointmentTime =
                request.appointmentTime();

        return toView(appointments.save(appointment));
    }

    private AppointmentView toView(
            Appointment appointment
    ) {
        return new AppointmentView(
                appointment.id,
                appointment.patient.id,
                appointment.doctor.id,
                appointment.doctor.name,
                appointment.appointmentTime,
                appointment.service,
                appointment.status.name()
        );
    }
}
