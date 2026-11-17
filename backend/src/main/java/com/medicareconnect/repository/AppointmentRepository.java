package com.medicareconnect.repository;

import com.medicareconnect.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    boolean existsByDoctorIdAndAppointmentTimeAndStatusNotAndIdNot(
            Long doctorId,
            LocalDateTime appointmentTime,
            Appointment.Status status,
            Long appointmentId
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

    @Query("""
        SELECT a
        FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.appointmentTime >= :start
          AND a.appointmentTime < :end
          AND a.status <> :cancelled
        ORDER BY a.appointmentTime ASC, a.id ASC
    """)
    List<Appointment> findActiveAppointmentsForDay(
            @Param("doctorId") Long doctorId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            @Param("cancelled") Appointment.Status cancelled
    );

    @Query("""
        SELECT COUNT(a)
        FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.appointmentTime >= :start
          AND a.appointmentTime < :end
          AND a.status <> :cancelled
    """)
    long countActiveAppointmentsForDay(
            @Param("doctorId") Long doctorId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            @Param("cancelled") Appointment.Status cancelled
    );
}
