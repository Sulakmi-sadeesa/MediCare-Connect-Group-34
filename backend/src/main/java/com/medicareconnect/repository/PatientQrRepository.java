package com.medicareconnect.repository;

import com.medicareconnect.entity.PatientQr;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientQrRepository
        extends JpaRepository<PatientQr, Long> {

    // Find QR record using its unique token
    Optional<PatientQr> findByQrToken(String qrToken);

    // Find QR record belonging to a patient
    Optional<PatientQr> findByPatientId(Long patientId);

    // Check whether a patient already has a QR record
    boolean existsByPatientId(Long patientId);

    // Check whether a QR token already exists
    boolean existsByQrToken(String qrToken);
}
