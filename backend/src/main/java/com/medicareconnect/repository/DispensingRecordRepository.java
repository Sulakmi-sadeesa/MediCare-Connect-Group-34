package com.medicareconnect.repository;

import com.medicareconnect.entity.DispensingRecord;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Set;

@Repository
public interface DispensingRecordRepository
        extends JpaRepository<DispensingRecord, Long> {

    // Get all medicines dispensed for a prescription
    @EntityGraph(attributePaths = {
            "prescription.patient.user",
            "prescription.doctor",
            "medicine",
            "staff.user"
    })
    List<DispensingRecord>
    findByPrescriptionIdOrderByDispensedAtDesc(
            Long prescriptionId
    );

    @EntityGraph(attributePaths = {
            "prescription.patient.user",
            "prescription.doctor",
            "medicine",
            "staff.user"
    })
    List<DispensingRecord>
    findAllByOrderByDispensedAtDesc();

    // Prevent dispensing the same item twice
    boolean existsByPrescriptionIdAndPrescriptionItemIndex(
            Long prescriptionId,
            Integer prescriptionItemIndex
    );

    // Get dispensing history for a patient
    @EntityGraph(attributePaths = {
            "prescription.patient.user",
            "prescription.doctor",
            "medicine",
            "staff.user"
    })
    List<DispensingRecord>
    findByPrescriptionPatientIdOrderByDispensedAtDesc(
            Long patientId
    );

    @Query("""
        SELECT DISTINCT record.prescription.id
        FROM DispensingRecord record
        WHERE record.prescription.id IN :prescriptionIds
        """)
    Set<Long> findDispensedPrescriptionIds(
            @Param("prescriptionIds")
            Collection<Long> prescriptionIds
    );
}
