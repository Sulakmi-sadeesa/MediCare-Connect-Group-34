package com.medicareconnect.repository;

import com.medicareconnect.entity.Patient;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {

    // Find patient profile using the login user's ID
    Optional<Patient> findByUserId(Long userId);
}
