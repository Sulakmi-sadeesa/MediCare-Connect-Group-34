package com.medicareconnect.repository;

import com.medicareconnect.entity.AuditLog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository
        extends JpaRepository<AuditLog, Long> {

    // Get audit logs for a specific user
    Page<AuditLog> findByActorUserId(
            Long actorUserId,
            Pageable pageable
    );

    // Filter audit logs by module
    Page<AuditLog> findByModuleIgnoreCase(
            String module,
            Pageable pageable
    );

    // Filter audit logs by action
    Page<AuditLog> findByActionIgnoreCase(
            String action,
            Pageable pageable
    );

    // Filter logs using both module and action
    Page<AuditLog> findByModuleIgnoreCaseAndActionIgnoreCase(
            String module,
            String action,
            Pageable pageable
    );
}
