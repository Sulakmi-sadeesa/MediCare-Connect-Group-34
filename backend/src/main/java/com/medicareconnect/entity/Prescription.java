// Stores prescription instructions provided by doctors to patients.

package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "prescriptions")
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Patient receiving the prescription
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    public Patient patient;

    // Doctor issuing the prescription
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "doctor_id", nullable = false)
    public Doctor doctor;

    // General medical instructions
    @Column(length = 4000)
    public String instructions;

    public LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "verified_by_staff_id")
    public Staff verifiedBy;

    public LocalDateTime verifiedAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "dispensed_by_staff_id")
    public Staff dispensedBy;

    public LocalDateTime dispensedAt;

    // Medicines included in this prescription
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "prescription_medicines",
            joinColumns = @JoinColumn(name = "prescription_id")
    )
    @OrderColumn(name = "item_order")
    public List<MedicineItem> medicines = new ArrayList<>();

    @Embeddable
    public static class MedicineItem {

        @Column(nullable = false)
        public String medicineName;

        @Column(nullable = false)
        public String dosage;

        @Column(nullable = false)
        public String frequency;

        @Column(nullable = false)
        public Integer durationDays;

        @Column(nullable = false)
        public Integer quantity;

        public String notes;

        public MedicineItem() {
        }

        public MedicineItem(
                String medicineName,
                String dosage,
                String frequency,
                Integer durationDays,
                Integer quantity,
                String notes
        ) {
            this.medicineName = medicineName;
            this.dosage = dosage;
            this.frequency = frequency;
            this.durationDays = durationDays;
            this.quantity = quantity;
            this.notes = notes;
        }
    }

    public Prescription() {
    }
}
