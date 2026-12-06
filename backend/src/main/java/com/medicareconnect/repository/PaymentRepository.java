package com.medicareconnect.repository;

import com.medicareconnect.entity.Payment;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    List<Payment>
    findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    List<Payment> findByStatus(
            Payment.Status status
    );

    List<Payment> findByAppointmentId(
            Long appointmentId
    );

    Optional<Payment> findByTransactionReference(
            String transactionReference
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(
            @Param("id") Long id
    );

    // Lock appointment payments during cancellation
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select p from Payment p
            where p.appointment.id = :appointmentId
            order by p.id
            """)
    List<Payment> findByAppointmentIdForUpdate(
            @Param("appointmentId") Long appointmentId
    );

    List<Payment>
    findAllByOrderByCreatedAtDesc();
}