package com.medicareconnect.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "staff")
public class Staff {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(optional = false)
    @JoinColumn(
        name = "user_id",
        unique = true,
        nullable = false
    )
    public User user;

    public String department;

    public String designation;

    public boolean active = true;

    public LocalDate dateOfBirth;

    public String gender;

    @Column(length = 500)
    public String address;

    public String emergencyContactName;

    public String emergencyContactNumber;

    public LocalDate startDate;

    public String employmentType;

    public String shift;

    // Former staff information

    @Column(nullable = false, columnDefinition = "boolean default false")
    public boolean archived = false;

    public LocalDateTime archivedAt;

    @Column(length = 1000)
    public String archiveReason;

    public LocalDateTime restoredAt;

    public Staff() {
    }
}