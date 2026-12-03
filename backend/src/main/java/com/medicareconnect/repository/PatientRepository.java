package com.medicareconnect.repository;

import com.medicareconnect.entity.Patient;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientRepository
        extends JpaRepository<Patient, Long> {

    Optional<Patient> findByUserId(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Patient p where p.user.id = :userId")
    Optional<Patient> findByUserIdForUpdate(@Param("userId") Long userId);

    Optional<Patient> findByPatientIdIgnoreCase(
            String patientId
    );

    List<Patient> findAllByOrderByIdDesc();

    @Query("""
        SELECT p
        FROM Patient p
        JOIN p.user u
        WHERE LOWER(p.patientId)
              LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(u.fullName)
              LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(u.email)
              LIKE LOWER(CONCAT('%', :query, '%'))
           OR u.phone LIKE CONCAT('%', :query, '%')
        ORDER BY p.id DESC
        """)
    List<Patient> searchPatients(
            @Param("query") String query
    );
}