package com.medicareconnect.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="prescriptions") public class Prescription {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(optional=false) public Patient patient;
 @ManyToOne(optional=false) public Doctor doctor;
 @Column(length=4000) public String instructions;
 public LocalDateTime createdAt=LocalDateTime.now();
}
