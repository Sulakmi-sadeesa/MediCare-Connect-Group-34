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
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    // Staff member who created the report
    @ManyToOne(fetch = FetchType.EAGER)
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

    // Report preparation status
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    public Status status = Status.DRAFT;

    public LocalDateTime createdAt = LocalDateTime.now();

    public LocalDateTime completedAt;

    // Private storage file name
    @Column(name = "stored_file_name", length = 100)
    public String storedFileName;

    // Original file name shown to the user
    @Column(name = "original_file_name", length = 255)
    public String originalFileName;

    // File content type
    @Column(name = "file_content_type", length = 100)
    public String fileContentType;

    // File size in bytes
    public Long fileSize;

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
