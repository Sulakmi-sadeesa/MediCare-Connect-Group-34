// Stores doctor profiles, specialties, departments, and consultation rooms.

package com.medicareconnect.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "doctors")
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne
    @JoinColumn(name = "user_id", unique = true)
    public User user;

    @Column(nullable = false)
    public String name;

    public String specialty;

    public String department;

    public String room;

    public boolean active = true;

    public Doctor() {
    }
}
