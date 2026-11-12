
package com.medicareconnect.repository;

import com.medicareconnect.entity.MedicalReport;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalReportRepository
        extends JpaRepository<MedicalReport, Long> {

    // Get reports belonging to the logged-in patient
    List<MedicalReport> findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    // Get reports using patient ID
    List<MedicalReport> findByPatientIdOrderByCreatedAtDesc(
            Long patientId
    );

    // Get reports from a specific department
    List<MedicalReport> findByDepartmentOrderByCreatedAtDesc(
            MedicalReport.Department department
    );

    // Get reports for a patient in a department
    List<MedicalReport>
    findByPatientIdAndDepartmentOrderByCreatedAtDesc(
            Long patientId,
            MedicalReport.Department department
    );
}
