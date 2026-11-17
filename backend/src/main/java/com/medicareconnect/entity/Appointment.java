// Stores the details when a patient books an appointment with a doctor.

package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "appointments",
    indexes = {
        @Index(
            name = "idx_appt_doctor_time",
            columnList = "doctor_id,appointment_time"
        )
    }
)
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    @ManyToOne(optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    public Doctor doctor;

    @Column(nullable = false)
    public LocalDateTime appointmentTime;

    @Column(nullable = false)
    public String service;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public Status status = Status.BOOKED;

    public Integer channelNumber;

    @Column(length = 2000)
    public String notes;

    @Column(name = "reception_consent_at")
    public Instant receptionConsentAt;

    public enum Status {
        BOOKED,
        CONFIRMED,
        CHECKED_IN,
        COMPLETED,
        CANCELLED
    }

    public Appointment() {
    }
}