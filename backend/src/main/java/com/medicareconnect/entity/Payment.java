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

    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    @ManyToOne
    @JoinColumn(name = "appointment_id")
    public Appointment appointment;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal amount;

    @Column(nullable = false, length = 3)
    public String currency = "LKR";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public Status status = Status.PENDING;

    @Column(nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    public LocalDateTime paidAt;

    public String transactionReference;

    public enum Status {
        PENDING,
        PAID,
        FAILED,
        REFUNDED,
        CANCELLED,
        REFUND_PENDING
    }

    public Payment() {
    }

    // Calculate the outstanding payment amount
    @Transient
    public BigDecimal getOutstandingAmount() {

        return status == Status.PENDING
                ? amount
                : BigDecimal.ZERO;
    }

    // Calculate the amount awaiting refund
    @Transient
    public BigDecimal getRefundPendingAmount() {

        return status == Status.REFUND_PENDING
                ? amount
                : BigDecimal.ZERO;
    }

    // Calculate the refunded amount
    @Transient
    public BigDecimal getRefundedAmount() {

        return status == Status.REFUNDED
                ? amount
                : BigDecimal.ZERO;
    }

    // Adjust payment when an appointment is cancelled
    public void cancelForAppointment() {

        if (status == Status.PENDING) {
            status = Status.CANCELLED;
        } else if (status == Status.PAID) {
            status = Status.REFUND_PENDING;
        }
    }

    @PrePersist
    @PreUpdate
    public void validate() {

        // Validate patient
        if (patient == null) {
            throw new IllegalArgumentException(
                    "Payment must belong to a patient"
            );
        }

        // Validate amount
        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Payment amount must be positive"
            );
        }

        // Validate amount precision
        if (amount.scale() > 2 ||
                amount.precision() - amount.scale() > 10) {

            throw new IllegalArgumentException(
                    "Invalid payment amount precision"
            );
        }

        // Validate currency
        if (currency == null ||
                !currency.trim().matches("[A-Za-z]{3}")) {

            throw new IllegalArgumentException(
                    "A valid currency code is required"
            );
        }

        currency = currency.trim()
                .toUpperCase(Locale.ROOT);

        // Validate payment status
        if (status == null) {
            throw new IllegalArgumentException(
                    "Payment status is required"
            );
        }

        // Initialize creation date
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        // Validate payment date
        if (paidAt != null &&
                paidAt.isBefore(createdAt)) {

            throw new IllegalArgumentException(
                    "Payment date cannot precede creation"
            );
        }

        // Validate completed payment dates
        if ((status == Status.PAID ||
                status == Status.REFUNDED ||
                status == Status.REFUND_PENDING) &&
                paidAt == null) {

            throw new IllegalArgumentException(
                    "Completed payments require a payment date"
            );
        }

        // Normalize transaction reference
        if (transactionReference != null) {

            transactionReference =
                    transactionReference.trim();

            if (transactionReference.isEmpty()) {
                transactionReference = null;
            }
        }
    }
}