package com.medicareconnect.repository;

import com.medicareconnect.entity.Medicine;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MedicineRepository
        extends JpaRepository<Medicine, Long> {

    // Find a medicine using its normalized name
    Optional<Medicine> findByNormalizedName(
            String normalizedName
    );

    // Get all active medicines
    List<Medicine> findByActiveTrueOrderByNameAsc();

    // Get all medicines
    List<Medicine> findAllByOrderByNameAsc();
}
