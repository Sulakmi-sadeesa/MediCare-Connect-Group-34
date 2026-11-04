// Stores medical reports for patients, including title, summary, and creation date.

package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "medical_reports")
public class MedicalReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Patient who owns this report
    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    // Staff member who created the report
    @ManyToOne
    @JoinColumn(name = "created_by_staff_id")
    public Staff createdBy;

    @Column(nullable = false)
    public String title;

    @Column(length = 4000)
    public String summary;

    // Department responsible for this report
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    public Department department;

    // Current report status
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    public Status status = Status.DRAFT;

    public LocalDateTime createdAt = LocalDateTime.now();

    public LocalDateTime completedAt;

    public enum Department {
        LAB,
        XRAY,
        SCAN,
        CONSULTATION
    }

    public enum Status {
        DRAFT,
        COMPLETED
    }

    public MedicalReport() {
    }
}
