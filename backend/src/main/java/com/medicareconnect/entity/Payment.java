// Stores payment information for appointments, including amount, status, and transaction reference.

package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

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

    @Column(
        nullable = false,
        precision = 12,
        scale = 2
    )
    public BigDecimal amount;

    @Column(nullable = false, length = 3)
    public String currency = "LKR";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public Status status = Status.PENDING;

    @Column(nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    public LocalDateTime paidAt;

    public String transactionReference;

    public enum Status {
        PENDING,
        PAID,
        FAILED,
        REFUNDED
    }

    public Payment() {
    }
}
