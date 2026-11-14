package com.medicareconnect.repository;

import com.medicareconnect.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    List<Appointment>
    findByPatientUserIdOrderByAppointmentTimeDesc(
            Long userId
    );

    boolean existsByDoctorIdAndAppointmentTimeAndStatusNot(
            Long doctorId,
            LocalDateTime appointmentTime,
            Appointment.Status status
    );

    List<Appointment>
    findByDoctorIdOrderByAppointmentTimeAsc(
            Long doctorId
    );

    List<Appointment> findByStatus(
            Appointment.Status status
    );

    List<Appointment> findByAppointmentTimeBetween(
            LocalDateTime start,
            LocalDateTime end
    );

    long countByDoctorIdAndAppointmentTimeBetween(
            Long doctorId,
            LocalDateTime start,
            LocalDateTime end
    );

    List<Appointment>
    findByPatientIdOrderByAppointmentTimeDesc(
            Long patientId
    );

    List<Appointment>
    findAllByOrderByAppointmentTimeDesc();
}