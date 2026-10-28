package com.medicareconnect.repository;

import com.medicareconnect.entity.Appointment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    // Get appointments belonging to the logged-in patient
    List<Appointment> findByPatientUserIdOrderByAppointmentTimeDesc(
            Long userId
    );

    // Check if a doctor already has a booking at this time
    boolean existsByDoctorIdAndAppointmentTimeAndStatusNot(
            Long doctorId,
            LocalDateTime appointmentTime,
            Appointment.Status status
    );

    // Get appointments for a particular doctor
    List<Appointment> findByDoctorIdOrderByAppointmentTimeAsc(
            Long doctorId
    );

    // Get appointments by status
    List<Appointment> findByStatus(
            Appointment.Status status
    );

    // Get appointments between two dates
    List<Appointment> findByAppointmentTimeBetween(
            LocalDateTime start,
            LocalDateTime end
    );
}
