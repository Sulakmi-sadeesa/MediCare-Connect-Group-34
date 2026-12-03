package com.medicareconnect.repository;

import com.medicareconnect.entity.PatientJourney;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientJourneyRepository
        extends JpaRepository<PatientJourney, Long> {

    List<PatientJourney>
    findByPatientIdOrderByCheckedInAtDescIdDesc(
            Long patientId
    );

    List<PatientJourney>
    findByStaffIdOrderByCheckedInAtDesc(
            Long staffId
    );

    List<PatientJourney> findByDepartmentAndStatus(
            PatientJourney.Department department,
            PatientJourney.Status status
    );

    List<PatientJourney>
    findByDepartmentAndStatusInOrderByCheckedInAtAscIdAsc(
            PatientJourney.Department department,
            List<PatientJourney.Status> statuses
    );

    List<PatientJourney>
    findAllByOrderByCheckedInAtDesc();

    @EntityGraph(attributePaths = {"patient.user", "staff"})
    Optional<PatientJourney> findWithPatientDetailsById(Long id);
}