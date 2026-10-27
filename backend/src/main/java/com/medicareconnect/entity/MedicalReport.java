package com.medicareconnect.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="medical_reports") public class MedicalReport {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(optional=false) public Patient patient;
 public String title;
 @Column(length=4000) public String summary;
 public LocalDateTime createdAt=LocalDateTime.now();
}
