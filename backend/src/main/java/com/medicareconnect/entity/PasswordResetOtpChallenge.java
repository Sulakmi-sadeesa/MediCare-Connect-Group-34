package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
        name = "password_reset_otp_challenges",
        indexes = {
                @Index(name = "idx_password_reset_user_created", columnList = "user_id, created_at"),
                @Index(name = "idx_password_reset_expires", columnList = "expires_at")
        }
)
public class PasswordResetOtpChallenge {

    @Id
    @Column(length = 36)
    public String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    public User user;

    @Column(name = "code_hash", nullable = false, length = 100)
    public String codeHash;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    public Instant expiresAt;

    @Column(name = "last_sent_at", nullable = false)
    public Instant lastSentAt;

    @Column(name = "consumed_at")
    public Instant consumedAt;

    @Column(name = "verified_at")
    public Instant verifiedAt;

    @Column(name = "failed_attempts", nullable = false)
    public int failedAttempts;

    @Column(name = "resend_count", nullable = false)
    public int resendCount;

    public PasswordResetOtpChallenge() {
    }
}
