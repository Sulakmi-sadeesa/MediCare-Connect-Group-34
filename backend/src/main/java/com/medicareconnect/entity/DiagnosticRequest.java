package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "diagnostic_requests")
public class DiagnosticRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "requested_by_staff_id", nullable = false)
    public Staff requestedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public MedicalReport.Department department;

    @Column(nullable = false, length = 255)
    public String testName;

    @Column(length = 4000)
    public String clinicalNotes;

    @Column(name = "result_summary", length = 4000)
    public String resultSummary;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public Status status = Status.REQUESTED;

    @Column(nullable = false)
    public LocalDateTime requestedAt = LocalDateTime.now();

    public LocalDateTime completedAt;

    @OneToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "result_report_id", nullable = false, unique = true)
    public MedicalReport resultReport;

    @Version
    public Long version;

    public enum Status {
        REQUESTED,
        COMPLETED
    }

    public DiagnosticRequest() {
    }
}
