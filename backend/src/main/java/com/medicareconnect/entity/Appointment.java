package com.medicareconnect.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="appointments",indexes={@Index(name="idx_appt_doctor_time",columnList="doctor_id,appointment_time")}) public class Appointment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(optional=false) public Patient patient;
 @ManyToOne(optional=false) public Doctor doctor;
 @Column(nullable=false) public LocalDateTime appointmentTime;
 @Column(nullable=false) public String service;
 @Enumerated(EnumType.STRING) public Status status=Status.BOOKED;
 public enum Status {BOOKED,CONFIRMED,CHECKED_IN,COMPLETED,CANCELLED}
}
