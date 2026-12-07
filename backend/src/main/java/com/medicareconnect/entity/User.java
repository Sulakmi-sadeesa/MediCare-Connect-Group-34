// Stores the login account details of all users, including Patients, Admins, Receptionists, Doctors, and Pharmacists.
// The passwordHash field must store securely hashed passwords, not plain-text passwords.

package com.medicareconnect.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "users",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = "email"),
        @UniqueConstraint(columnNames = "staff_id")
    }
)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String fullName;

    @Column(nullable = false)
    public String email;

    @Column(name = "staff_id")
    public String staffId;

    public String phone;

    @Column(nullable = false)
    public String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public Role role;

    @Column
    public Boolean enabled = true;

    @Lob
    @Column(name = "profile_photo", columnDefinition = "LONGTEXT")
    public String profilePhoto;

    public enum Role {
        PATIENT,
        ADMIN,
        RECEPTIONIST,
        DOCTOR,
        PHARMACIST,
        LAB,
        XRAY,
        SCAN
    }

    public User() {
    }
}