package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "audit_logs",
    indexes = {
        @Index(
            name = "idx_audit_created_at",
            columnList = "created_at"
        ),
        @Index(
            name = "idx_audit_actor_id",
            columnList = "actor_user_id"
        )
    }
)
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // User who performed the action
    @Column(name = "actor_user_id")
    public Long actorUserId;

    // Role of the user at the time of the action
    @Column(length = 40)
    public String actorRole;

    // Action such as CREATE, UPDATE or DISPENSE
    @Column(nullable = false, length = 60)
    public String action;

    // Module such as PATIENT, PHARMACY or PAYMENT
    @Column(nullable = false, length = 60)
    public String module;

    // ID of the affected record
    public Long targetId;

    // Short description without sensitive medical data
    @Column(length = 500)
    public String description;

    // SUCCESS or FAILURE
    @Column(nullable = false, length = 20)
    public String status = "SUCCESS";

    // Time when the action was recorded
    @Column(
        name = "created_at",
        nullable = false,
        updatable = false
    )
    public LocalDateTime createdAt;

    public AuditLog() {
    }

    @PrePersist
    public void beforeSave() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
