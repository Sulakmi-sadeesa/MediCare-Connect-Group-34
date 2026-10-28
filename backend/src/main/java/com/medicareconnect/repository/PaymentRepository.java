package com.medicareconnect.repository;

import com.medicareconnect.entity.Payment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    // Get payment history for the logged-in patient
    List<Payment> findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    // Find payments by status
    List<Payment> findByStatus(
            Payment.Status status
    );

    // Find payments related to an appointment
    List<Payment> findByAppointmentId(
            Long appointmentId
    );

    // Search by transaction reference
    Optional<Payment> findByTransactionReference(
            String transactionReference
    );
}
