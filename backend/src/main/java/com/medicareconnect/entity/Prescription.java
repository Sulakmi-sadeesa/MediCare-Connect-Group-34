// Stores prescription instructions provided by doctors to patients.

package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "prescriptions")
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    @ManyToOne(optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    public Doctor doctor;

    @Column(length = 4000)
    public String instructions;

    public LocalDateTime createdAt = LocalDateTime.now();

    public Prescription() {
    }
}
