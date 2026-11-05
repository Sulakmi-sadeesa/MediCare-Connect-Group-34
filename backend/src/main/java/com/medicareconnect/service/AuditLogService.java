package com.medicareconnect.service;

import com.medicareconnect.entity.AuditLog;
import com.medicareconnect.repository.AuditLogRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.GrantedAuthority;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogs;

    public AuditLogService(
            AuditLogRepository auditLogs
    ) {
        this.auditLogs = auditLogs;
    }

    // Save an audit record in a separate transaction
    @Transactional(
            propagation = Propagation.REQUIRES_NEW
    )
    public void log(
            String action,
            String module,
            Long targetId,
            String description
    ) {
        logWithStatus(
                action,
                module,
                targetId,
                description,
                "SUCCESS"
        );
    }

    // Save an audit record with a specific status
    @Transactional(
            propagation = Propagation.REQUIRES_NEW
    )
    public void logWithStatus(
            String action,
            String module,
            Long targetId,
            String description,
            String status
    ) {
        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        AuditLog auditLog = new AuditLog();

        // Get user details from Spring Security
        if (authentication != null &&
                authentication.isAuthenticated()) {

            try {
                auditLog.actorUserId = Long.valueOf(
                        authentication.getName()
                );
            } catch (NumberFormatException ex) {
                auditLog.actorUserId = null;
            }

            // Get the user's first application role
            auditLog.actorRole = authentication
                    .getAuthorities()
                    .stream()
                    .map(GrantedAuthority::getAuthority)
                    .filter(role ->
                            role.startsWith("ROLE_")
                    )
                    .findFirst()
                    .orElse("UNKNOWN");
        } else {
            auditLog.actorRole = "ANONYMOUS";
        }

        // Save only controlled audit information
        auditLog.action = clean(action, 60);
        auditLog.module = clean(module, 60);
        auditLog.targetId = targetId;
        auditLog.description = clean(description, 500);
        auditLog.status = clean(status, 20);

        auditLogs.save(auditLog);
    }

    // Remove control characters and limit text length
    private String clean(
            String value,
            int maxLength
    ) {
        if (value == null) {
            return "";
        }

        String cleaned = value
                .replaceAll("[\\p{Cntrl}]", " ")
                .trim();

        return cleaned.length() > maxLength
                ? cleaned.substring(0, maxLength)
                : cleaned;
    }
}
