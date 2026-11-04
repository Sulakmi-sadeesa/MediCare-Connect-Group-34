package com.medicareconnect.repository;

import com.medicareconnect.entity.PatientJourney;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientJourneyRepository
        extends JpaRepository<PatientJourney, Long> {

    // Get a patient's complete journey
    List<PatientJourney>
    findByPatientIdOrderByCheckedInAtDescIdDesc(
            Long patientId
    );

    // Get visits recorded by a staff member
    List<PatientJourney>
    findByStaffIdOrderByCheckedInAtDesc(
            Long staffId
    );
}
