package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "patient_journey",
    indexes = {
        @Index(
            name = "idx_journey_patient",
            columnList = "patient_id"
        )
    }
)
public class PatientJourney {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Patient associated with the journey
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    // Staff member who recorded the visit
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "staff_id", nullable = false)
    public Staff staff;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public Department department;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public Status status = Status.CHECKED_IN;

    @Column(name = "checked_in_at", nullable = false)
    public LocalDateTime checkedInAt;

    @Column(name = "completed_at")
    public LocalDateTime completedAt;

    @Column(length = 500)
    public String notes;

    public enum Department {
        RECEPTION,
        CONSULTATION,
        LAB,
        XRAY,
        SCAN,
        PHARMACY
    }

    public enum Status {
        CHECKED_IN,
        IN_PROGRESS,
        COMPLETED,
        CANCELLED
    }

    @PrePersist
    public void onCreate() {
        if (checkedInAt == null) {
            checkedInAt = LocalDateTime.now();
        }
    }
}
