package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "medicines",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_medicine_name",
            columnNames = "normalized_name"
        )
    }
)
public class Medicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Medicine name shown to users
    @Column(nullable = false)
    public String name;

    // Lowercase name used to avoid duplicates
    @Column(name = "normalized_name", nullable = false)
    public String normalizedName;

    // Available stock quantity
    @Column(nullable = false)
    public Integer stockQuantity = 0;

    // Reorder warning level
    @Column(nullable = false)
    public Integer reorderLevel = 10;

    // Whether medicine is available for dispensing
    @Column(nullable = false)
    public boolean active = true;

    public LocalDateTime updatedAt = LocalDateTime.now();

    // Prevent conflicting stock updates
    @Version
    public Long version;

    public Medicine() {
    }

    @PrePersist
    @PreUpdate
    public void updateTimestamp() {
        updatedAt = LocalDateTime.now();
    }
}
