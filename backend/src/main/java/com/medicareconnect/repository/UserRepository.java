package com.medicareconnect.repository;

import com.medicareconnect.entity.User;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where lower(u.email) = lower(:email)")
    Optional<User> lockPatientEmail(
            @Param("email") String email
    );

    // Find a user by email
    Optional<User> findByEmailIgnoreCase(String email);

    // Find a staff member by Staff ID
    Optional<User> findByStaffIdIgnoreCase(String staffId);

    // Find accounts using phone number
    List<User> findByPhoneIgnoreCase(String phone);

    // Check whether an email is already registered
    boolean existsByEmailIgnoreCase(String email);
}