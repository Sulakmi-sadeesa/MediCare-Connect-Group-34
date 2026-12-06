package com.medicareconnect.repository;

import com.medicareconnect.entity.Appointment;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    // Lock appointment during payment and cancellation
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Appointment a where a.id = :id")
    Optional<Appointment> findByIdForUpdate(
            @Param("id") Long id
    );

    List<Appointment>
    findByPatientUserIdOrderByAppointmentTimeDesc(
            Long userId
    );

    @Query("select a.doctor.id from Appointment a where a.id = :id")
    Optional<Long> findDoctorIdById(
            @Param("id") Long id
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

    List<Appointment>
    findByDoctorIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThanOrderByChannelNumberAsc(
            Long doctorId,
            LocalDateTime start,
            LocalDateTime end
    );

    List<Appointment>
    findByDoctorIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThan(
            Long doctorId,
            LocalDateTime start,
            LocalDateTime end
    );

    List<Appointment>
    findByDoctorIdInAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThan(
            Collection<Long> doctorIds,
            LocalDateTime start,
            LocalDateTime end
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

    Optional<Appointment>
    findFirstByPatientIdAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThanAndStatusInOrderByAppointmentTimeAsc(
            Long patientId,
            LocalDateTime start,
            LocalDateTime end,
            Collection<Appointment.Status> statuses
    );

    List<Appointment>
    findAllByOrderByAppointmentTimeDesc();
}