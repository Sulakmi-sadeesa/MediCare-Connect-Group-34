package com.medicareconnect.repository;

import com.medicareconnect.entity.MedicalReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalReportRepository
        extends JpaRepository<MedicalReport, Long> {

    List<MedicalReport>
    findByPatientUserIdOrderByCreatedAtDesc(
            Long userId
    );

    List<MedicalReport>
    findByPatientIdOrderByCreatedAtDesc(
            Long patientId
    );

    List<MedicalReport>
    findByDepartmentOrderByCreatedAtDesc(
            MedicalReport.Department department
    );

    List<MedicalReport>
    findByPatientIdAndDepartmentOrderByCreatedAtDesc(
            Long patientId,
            MedicalReport.Department department
    );

    List<MedicalReport>
    findAllByOrderByCreatedAtDesc();
}