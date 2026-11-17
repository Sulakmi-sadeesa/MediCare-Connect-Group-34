package com.medicareconnect.repository;

import com.medicareconnect.entity.Doctor;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    // Serialize appointment reservations for a doctor.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Doctor d where d.id = :id")
    Optional<Doctor> findByIdForUpdate(@Param("id") Long id);
}
