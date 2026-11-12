package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "dispensing_records")
public class DispensingRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Prescription used for dispensing
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id", nullable = false)
    public Prescription prescription;

    // Medicine removed from inventory
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "medicine_id", nullable = false)
    public Medicine medicine;

    // Pharmacist responsible for dispensing
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "staff_id", nullable = false)
    public Staff staff;

    // Position of the medicine in the prescription
    @Column(nullable = false)
    public Integer prescriptionItemIndex;

    // Number of units dispensed
    @Column(nullable = false)
    public Integer quantity;

    @Column(nullable = false)
    public LocalDateTime dispensedAt = LocalDateTime.now();

    public DispensingRecord() {
    }
}
