package com.medicareconnect.repository;

import com.medicareconnect.entity.Staff;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {

    // Find staff profile using user ID
    Optional<Staff> findByUserId(Long userId);

    // Find all active staff
    List<Staff> findByActiveTrue();

    // Find staff by department
    List<Staff> findByDepartmentIgnoreCase(String department);

    // Find active staff by department
    List<Staff> findByDepartmentIgnoreCaseAndActiveTrue(
            String department
    );

    // Find staff using user email
    Optional<Staff> findByUserEmailIgnoreCase(String email);

    // Find staff using staff ID
    Optional<Staff> findByUserStaffIdIgnoreCase(String staffId);
}
