
package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;

@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Link the payment to its patient
    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    // Link the payment to an appointment when available
    @ManyToOne
    @JoinColumn(name = "appointment_id")
    public Appointment appointment;

    // Store the payment amount with two decimal places
    @Column(
        nullable = false,
        precision = 12,
        scale = 2
    )
    public BigDecimal amount;

    // Store the payment currency
    @Column(nullable = false, length = 3)
    public String currency = "LKR";

    // Track the current payment status
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public Status status = Status.PENDING;

    // Record when the payment was created
    @Column(nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    // Record when the payment was completed
    public LocalDateTime paidAt;

    // Store the external or internal transaction reference
    public String transactionReference;

    public enum Status {
        PENDING,
        PAID,
        FAILED,
        REFUNDED
    }

    public Payment() {
    }

    @PrePersist
    @PreUpdate
    public void validate() {

        // Ensure every payment belongs to a patient
        if (patient == null) {
            throw new IllegalArgumentException(
                "Payment must belong to a patient"
            );
        }

        // Validate the payment amount
        if (amount == null ||
            amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                "Payment amount must be positive"
            );
        }

        // Prevent values exceeding the database precision
        if (amount.scale() > 2 ||
            amount.precision() - amount.scale() > 10) {

            throw new IllegalArgumentException(
                "Invalid payment amount precision"
            );
        }

        // Validate the currency code
        if (currency == null ||
            !currency.trim().matches("[A-Za-z]{3}")) {

            throw new IllegalArgumentException(
                "A valid currency code is required"
            );
        }

        currency = currency.trim()
            .toUpperCase(Locale.ROOT);

        // Ensure the payment has a valid status
        if (status == null) {
            throw new IllegalArgumentException(
                "Payment status is required"
            );
        }

        // Initialize the creation timestamp when missing
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        // Prevent invalid payment timestamps
        if (paidAt != null &&
            paidAt.isBefore(createdAt)) {

            throw new IllegalArgumentException(
                "Payment date cannot precede creation"
            );
        }

        // Require a completion date for completed payments
        if ((status == Status.PAID ||
             status == Status.REFUNDED) &&
            paidAt == null) {

            throw new IllegalArgumentException(
                "Completed payments require a payment date"
            );
        }

        // Normalize the transaction reference
        if (transactionReference != null) {
            transactionReference =
                transactionReference.trim();

            if (transactionReference.isEmpty()) {
                transactionReference = null;
            }
        }
    }
}
