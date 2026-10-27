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

    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    public String title;

    @Column(length = 4000)
    public String summary;

    public LocalDateTime createdAt = LocalDateTime.now();

    public MedicalReport() {
    }
}
