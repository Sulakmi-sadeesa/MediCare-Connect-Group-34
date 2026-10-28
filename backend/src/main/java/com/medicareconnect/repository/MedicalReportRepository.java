package com.medicareconnect.repository;

import com.medicareconnect.entity.MedicalReport;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalReportRepository
        extends JpaRepository<MedicalReport, Long> {

    // Get medical reports belonging to the logged-in patient
    List<MedicalReport> findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    // Get reports by patient profile ID
    List<MedicalReport> findByPatientIdOrderByCreatedAtDesc(
            Long patientId
    );
}
