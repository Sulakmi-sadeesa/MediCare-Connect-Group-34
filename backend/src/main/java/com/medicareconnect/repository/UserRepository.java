package com.medicareconnect.repository;

import com.medicareconnect.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Find a user by email
    Optional<User> findByEmailIgnoreCase(String email);

    // Find a staff member by Staff ID
    Optional<User> findByStaffIdIgnoreCase(String staffId);

    // Find accounts using the phone number entered on the login page
    List<User> findByPhoneIgnoreCase(String phone);

    // Check whether an email is already registered
    boolean existsByEmailIgnoreCase(String email);
}
