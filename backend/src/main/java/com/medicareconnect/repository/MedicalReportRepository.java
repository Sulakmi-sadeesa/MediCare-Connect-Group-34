package com.medicareconnect.repository;
import com.medicareconnect.entity.MedicalReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface MedicalReportRepository extends JpaRepository<MedicalReport,Long> {
 List<MedicalReport> findByPatientUserIdOrderByCreatedAtDesc(Long userId);
}
