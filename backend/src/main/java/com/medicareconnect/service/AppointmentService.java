package com.medicareconnect.service;

import com.medicareconnect.dto.AppointmentRequest;
import com.medicareconnect.entity.Appointment;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.AppointmentRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.PatientRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final EntityManager entityManager;

    public AppointmentService(
            AppointmentRepository appointments,
            PatientRepository patients,
            DoctorRepository doctors,
            EntityManager entityManager
    ) {
        this.appointments = appointments;
        this.patients = patients;
        this.doctors = doctors;
        this.entityManager = entityManager;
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

    @Transactional
    public AppointmentView book(
            Long userId,
            AppointmentRequest request
    ) {
        if (request == null ||
                request.doctorId() == null ||
                request.appointmentTime() == null ||
                request.service() == null ||
                request.service().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor, appointment time and service are required"
            );
        }

        validateFutureTime(request.appointmentTime());

        Patient patient = getPatient(userId);
        Doctor doctor = getLockedDoctor(request.doctorId());

        ensureSlotAvailable(
                doctor.id,
                request.appointmentTime(),
                null
        );

        Appointment appointment = new Appointment();
        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime = request.appointmentTime();
        appointment.service = request.service().trim();
        appointment.status = Appointment.Status.BOOKED;

        appointment.channelNumber = nextChannelNumber(
                doctor.id,
                request.appointmentTime()
        );

        return toView(
                appointments.saveAndFlush(appointment)
        );
    }

    @Transactional(readOnly = true)
    public List<AppointmentView> myAppointments(
            Long userId
    ) {
        getPatient(userId);

        return appointments
                .findByPatientUserIdOrderByAppointmentTimeDesc(
                        userId
                )
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public AppointmentView myAppointment(
            Long appointmentId,
            Long userId
    ) {
        Appointment appointment =
                getOwnedAppointment(appointmentId, userId);

        return toView(appointment);
    }

    @Transactional
    public AppointmentView cancel(
            Long appointmentId,
            Long userId
    ) {
        Appointment appointment =
                getOwnedAppointment(appointmentId, userId);

        if (!canModify(appointment)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be cancelled"
            );
        }

        if (!appointment.appointmentTime
                .isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Past appointments cannot be cancelled"
            );
        }

        appointment.status = Appointment.Status.CANCELLED;

        return toView(
                appointments.saveAndFlush(appointment)
        );
    }

    @Transactional
    public AppointmentView reschedule(
            Long appointmentId,
            Long userId,
            LocalDateTime newTime
    ) {
        if (newTime == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New appointment time is required"
            );
        }

        validateFutureTime(newTime);

        Appointment appointment =
                getOwnedAppointment(appointmentId, userId);

        if (!canModify(appointment)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be rescheduled"
            );
        }

        if (!appointment.appointmentTime
                .isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Past appointments cannot be rescheduled"
            );
        }

        Doctor doctor = getLockedDoctor(
                appointment.doctor.id
        );

        if (!appointment.appointmentTime.equals(newTime)) {
            ensureSlotAvailable(
                    doctor.id,
                    newTime,
                    appointment.id
            );

            appointment.channelNumber = nextChannelNumber(
                    doctor.id,
                    newTime
            );
        }

        appointment.appointmentTime = newTime;
        appointment.status = Appointment.Status.BOOKED;

        return toView(
                appointments.saveAndFlush(appointment)
        );
    }

    private Patient getPatient(Long userId) {
        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return patients.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );
    }

    private Doctor getLockedDoctor(Long doctorId) {
        if (doctorId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor ID is required"
            );
        }

        Doctor doctor = entityManager.find(
                Doctor.class,
                doctorId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (doctor == null || !doctor.active) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Active doctor not found"
            );
        }

        return doctor;
    }

    private Appointment getOwnedAppointment(
            Long appointmentId,
            Long userId
    ) {
        if (appointmentId == null || userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment and user are required"
            );
        }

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

        return appointment;
    }

    private void validateFutureTime(
            LocalDateTime appointmentTime
    ) {
        if (!appointmentTime.isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
            );
        }
    }

    private void ensureSlotAvailable(
            Long doctorId,
            LocalDateTime appointmentTime,
            Long excludedAppointmentId
    ) {
        boolean booked;

        if (excludedAppointmentId == null) {
            booked = appointments
                    .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                            doctorId,
                            appointmentTime,
                            Appointment.Status.CANCELLED
                    );
        } else {
            booked = appointments
                    .existsByDoctorIdAndAppointmentTimeAndStatusNotAndIdNot(
                            doctorId,
                            appointmentTime,
                            Appointment.Status.CANCELLED,
                            excludedAppointmentId
                    );
        }

        if (booked) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot already booked"
            );
        }
    }

    private int nextChannelNumber(
            Long doctorId,
            LocalDateTime appointmentTime
    ) {
        LocalDate date = appointmentTime.toLocalDate();
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = start.plusDays(1);

        List<Appointment> existing = appointments
                .findActiveAppointmentsForDay(
                        doctorId,
                        start,
                        end,
                        Appointment.Status.CANCELLED
                );

        int highest = existing.stream()
                .map(a -> a.channelNumber)
                .filter(number -> number != null)
                .mapToInt(Integer::intValue)
                .max()
                .orElse(0);

        return highest + 1;
    }

    private boolean canModify(
            Appointment appointment
    ) {
        return appointment.status == Appointment.Status.BOOKED
                || appointment.status == Appointment.Status.CONFIRMED;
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
