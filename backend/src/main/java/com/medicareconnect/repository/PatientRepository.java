package com.medicareconnect.repository;
import com.medicareconnect.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface PatientRepository extends JpaRepository<Patient,Long> {
 Optional<Patient> findByUserId(Long userId);
}
