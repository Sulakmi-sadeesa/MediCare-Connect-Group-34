package com.medicareconnect.repository;

import com.medicareconnect.entity.Staff;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {

    // Find staff profile using User ID
    Optional<Staff> findByUserId(Long userId);

    // Get all active staff members
    List<Staff> findByActiveTrue();

    // Find staff members by department
    List<Staff> findByDepartmentIgnoreCase(String department);
}
