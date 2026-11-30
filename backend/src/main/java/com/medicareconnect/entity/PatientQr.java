package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "patient_qr", uniqueConstraints = {
    @UniqueConstraint(columnNames = "qr_token"),
    @UniqueConstraint(columnNames = "patient_id")
})
public class PatientQr {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    @Column(name = "qr_token", nullable = false,
            unique = true, length = 100)
    public String qrToken;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    public PatientQr() {
    }

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
