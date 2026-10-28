package com.medicareconnect.repository;

import com.medicareconnect.entity.Doctor;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    // Get active doctors
    List<Doctor> findByActiveTrue();

    // Search doctors by specialty
    List<Doctor> findBySpecialtyIgnoreCase(String specialty);

    // Find doctor profile using User ID
    Optional<Doctor> findByUserId(Long userId);
}
