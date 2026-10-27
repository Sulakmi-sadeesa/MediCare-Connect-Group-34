package com.medicareconnect.repository;
import com.medicareconnect.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface PrescriptionRepository extends JpaRepository<Prescription,Long> {
 List<Prescription> findByPatientUserIdOrderByCreatedAtDesc(Long userId);
}
