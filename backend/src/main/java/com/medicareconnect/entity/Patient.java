package com.medicareconnect.entity;
import jakarta.persistence.*;
import java.time.LocalDate;
@Entity @Table(name="patients") public class Patient {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @OneToOne(optional=false) @JoinColumn(name="user_id",unique=true) public User user;
 public LocalDate dateOfBirth;
 public String gender;
 public String address;
}
