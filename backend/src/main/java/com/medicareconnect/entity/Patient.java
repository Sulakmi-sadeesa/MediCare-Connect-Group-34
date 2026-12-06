package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(
        name = "user_id",
        unique = true,
        nullable = false
    )
    public User user;

    @Column(name = "patient_code", unique = true, length = 40)
    public String patientId;

    @Column(length = 20)
    public String bloodGroup;

    @Column(length = 2000)
    public String allergies;

    @Column(name = "national_id", length = 12)
    public String nationalId;

    @Column(name = "registered_at")
    public Instant registeredAt;

    public LocalDate dateOfBirth;

    public String gender;

    public String address;

    @Column(name = "privacy_notice_accepted_at")
    public Instant privacyNoticeAcceptedAt;

    @Column(name = "portal_invitation_consent_at")
    public Instant portalInvitationConsentAt;

    @Column(name = "height_cm")
    public Double heightCm;

    @Column(name = "weight_kg")
    public Double weightKg;

    @Column(name = "emergency_contact", length = 20)
    public String emergencyContact;

    @PrePersist
    void markRegistration() {

        if (registeredAt == null) {

            registeredAt = Instant.now();

        }
    }

    public Patient() {
    }
}