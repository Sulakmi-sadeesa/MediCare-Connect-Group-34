package com.medicareconnect.repository;

import com.medicareconnect.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrescriptionRepository
        extends JpaRepository<Prescription, Long> {

    List<Prescription>
    findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    List<Prescription>
    findByPatientIdOrderByCreatedAtDesc(
            Long patientId
    );

    List<Prescription>
    findByDoctorIdOrderByCreatedAtDesc(
            Long doctorId
    );

    List<Prescription>
    findAllByOrderByCreatedAtDesc();
}