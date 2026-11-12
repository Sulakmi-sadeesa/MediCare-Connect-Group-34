package com.medicareconnect.repository;

import com.medicareconnect.entity.Prescription;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrescriptionRepository
        extends JpaRepository<Prescription, Long> {

    // Get prescriptions belonging to the logged-in patient
    List<Prescription> findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    // Get prescriptions for a patient
    List<Prescription> findByPatientIdOrderByCreatedAtDesc(
            Long patientId
    );

    // Get prescriptions issued by a doctor
    List<Prescription> findByDoctorIdOrderByCreatedAtDesc(
            Long doctorId
    );
}
