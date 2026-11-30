package com.medicareconnect.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(
        name = "account_invitations",
        indexes = @Index(
                name = "idx_account_invitation_user",
                columnList = "user_id"
        ),
        uniqueConstraints = @UniqueConstraint(
                name = "uk_account_invitation_token_hash",
                columnNames = "token_hash"
        )
)
public class AccountInvitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    public User user;

    @Column(name = "token_hash", nullable = false, length = 64)
    public String tokenHash;

    @Column(name = "expires_at", nullable = false)
    public Instant expiresAt;

    @Column(name = "accepted_at")
    public Instant acceptedAt;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt;

    public AccountInvitation() {
    }

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
