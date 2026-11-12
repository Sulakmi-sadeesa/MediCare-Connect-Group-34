package com.medicareconnect.repository;

import com.medicareconnect.entity.DispensingRecord;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DispensingRecordRepository
        extends JpaRepository<DispensingRecord, Long> {

    // Get all medicines dispensed for a prescription
    List<DispensingRecord>
    findByPrescriptionIdOrderByDispensedAtDesc(
            Long prescriptionId
    );

    // Prevent dispensing the same item twice
    boolean existsByPrescriptionIdAndPrescriptionItemIndex(
            Long prescriptionId,
            Integer prescriptionItemIndex
    );

    // Get dispensing history for a patient
    List<DispensingRecord>
    findByPrescriptionPatientIdOrderByDispensedAtDesc(
            Long patientId
    );
}
