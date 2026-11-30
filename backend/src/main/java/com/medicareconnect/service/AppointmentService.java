// Contains booking, appointment history, and cancellation logic.
// Database-level locking or equivalent protection is still required to prevent simultaneous bookings for the same time slot.

package com.medicareconnect.service;

import com.medicareconnect.dto.AppointmentRequest;
import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public AppointmentService(
            AppointmentRepository appointments,
            PatientRepository patients,
            DoctorRepository doctors) {

        this.appointments = appointments;
        this.patients = patients;
        this.doctors = doctors;
    }

    public record AppointmentView(
            Long id,
            Long patientId,
            Long doctorId,
            String doctorName,
            LocalDateTime appointmentTime,
            String service,
            String status
    ) {}

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AppointmentView book(
            Long userId,
            AppointmentRequest request) {

        Patient patient = patients.findByUserId(userId)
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
                                "Active doctor not found"
                        )
                );

        if (request.appointmentTime() == null ||
                !request.appointmentTime()
                        .isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
            );
        }
        DoctorAvailability.ensureAvailable(doctor, request.appointmentTime());

        if (request.service() == null ||
                request.service().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service is required"
            );
        }

        boolean booked = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        doctor.id,
                        request.appointmentTime(),
                        Appointment.Status.CANCELLED
                );

        if (booked) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot already booked"
            );
        }

        Appointment appointment = new Appointment();
        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime = request.appointmentTime();
        appointment.service = request.service();
        appointment.status = Appointment.Status.BOOKED;

        return toView(appointments.save(appointment));
    }

    @Transactional(readOnly = true)
    public List<AppointmentView> myAppointments(Long userId) {

        return appointments
                .findByPatientUserIdOrderByAppointmentTimeDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public AppointmentView cancel(
            Long appointmentId,
            Long userId) {

        Appointment appointment = appointments
                .findById(appointmentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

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

    private AppointmentView toView(Appointment appointment) {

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
