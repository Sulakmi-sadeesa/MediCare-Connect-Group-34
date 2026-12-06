package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class EmailPasswordReset {

    @Id
    public Long userId;

    @Column(nullable = false)
    public String hash;

    public Instant expiresAt;
    public Instant sentAt;
    public Instant windowStart;

    public int attempts;
    public int sends;

    public boolean verified;
    public boolean consumed;
}