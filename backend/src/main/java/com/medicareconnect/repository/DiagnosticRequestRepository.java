package com.medicareconnect.repository;

import com.medicareconnect.entity.DiagnosticRequest;
import com.medicareconnect.entity.MedicalReport;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiagnosticRequestRepository
        extends JpaRepository<DiagnosticRequest, Long> {

    List<DiagnosticRequest> findByDepartmentOrderByRequestedAtAsc(
            MedicalReport.Department department
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select request from DiagnosticRequest request where request.id = :id")
    Optional<DiagnosticRequest> findByIdForUpdate(@Param("id") Long id);

    boolean existsByResultReport_Id(Long resultReportId);
}
