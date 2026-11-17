
package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.Locale;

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

    // Store the medicine name displayed to users
    @Column(nullable = false)
    public String name;

    // Store a normalized name to prevent duplicates
    @Column(name = "normalized_name", nullable = false)
    public String normalizedName;

    // Track the available medicine quantity
    @Column(nullable = false)
    public Integer stockQuantity = 0;

    // Define the minimum stock warning level
    @Column(nullable = false)
    public Integer reorderLevel = 10;

    // Control whether the medicine can be dispensed
    @Column(nullable = false)
    public boolean active = true;

    // Track the most recent medicine update
    public LocalDateTime updatedAt = LocalDateTime.now();

    // Prevent conflicting inventory updates
    @Version
    public Long version;

    public Medicine() {
    }

    @PrePersist
    @PreUpdate
    public void validateAndUpdate() {

        // Validate the medicine name
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                "Medicine name is required"
            );
        }

        name = name.trim()
                .replaceAll("\\s+", " ");

        // Normalize the name for duplicate detection
        normalizedName = name.toLowerCase(Locale.ROOT);

        // Prevent negative stock quantities
        if (stockQuantity == null || stockQuantity < 0) {
            throw new IllegalArgumentException(
                "Stock quantity cannot be negative"
            );
        }

        // Prevent invalid reorder levels
        if (reorderLevel == null || reorderLevel < 0) {
            throw new IllegalArgumentException(
                "Reorder level cannot be negative"
            );
        }

        // Update the modification timestamp
        updatedAt = LocalDateTime.now();
    }

    public boolean isLowStock() {
        return active
            && stockQuantity != null
            && reorderLevel != null
            && stockQuantity <= reorderLevel;
    }

    public boolean hasEnoughStock(int quantity) {
        return active
            && quantity > 0
            && stockQuantity != null
            && stockQuantity >= quantity;
    }
}
