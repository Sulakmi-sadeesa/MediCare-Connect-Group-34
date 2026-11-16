package com.medicareconnect.repository;

import com.medicareconnect.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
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

    List<Payment>
    findAllByOrderByCreatedAtDesc();
}