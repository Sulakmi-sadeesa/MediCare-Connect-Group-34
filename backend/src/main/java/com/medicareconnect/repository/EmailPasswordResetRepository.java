package com.medicareconnect.repository;

import com.medicareconnect.entity.EmailPasswordReset;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmailPasswordResetRepository
        extends JpaRepository<EmailPasswordReset, Long> {
}