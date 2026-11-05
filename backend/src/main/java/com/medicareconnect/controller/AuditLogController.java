package com.medicareconnect.controller;

import com.medicareconnect.entity.AuditLog;
import com.medicareconnect.repository.AuditLogRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/admin/audit-logs")
@PreAuthorize("hasRole('ADMIN')")
public class AuditLogController {

    private final AuditLogRepository auditLogs;

    public AuditLogController(
            AuditLogRepository auditLogs
    ) {
        this.auditLogs = auditLogs;
    }

    public record AuditLogView(
            Long id,
            Long actorUserId,
            String actorRole,
            String action,
            String module,
            Long targetId,
            String description,
            String status,
            LocalDateTime createdAt
    ) {}

    // Get audit logs with optional filters
    @GetMapping
    public Page<AuditLogView> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) Long actorUserId
    ) {
        // Prevent invalid pagination values
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid page or size"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Direction.DESC,
                        "createdAt"
                ).and(
                        Sort.by(
                                Sort.Direction.DESC,
                                "id"
                        )
                )
        );

        Page<AuditLog> result;

        // Filter by user ID when supplied
        if (actorUserId != null) {
            result = auditLogs.findByActorUserId(
                    actorUserId,
                    pageable
            );

        // Filter by both module and action
        } else if (hasText(module) && hasText(action)) {
            result = auditLogs
                    .findByModuleIgnoreCaseAndActionIgnoreCase(
                            module.trim(),
                            action.trim(),
                            pageable
                    );

        // Filter by module
        } else if (hasText(module)) {
            result = auditLogs.findByModuleIgnoreCase(
                    module.trim(),
                    pageable
            );

        // Filter by action
        } else if (hasText(action)) {
            result = auditLogs.findByActionIgnoreCase(
                    action.trim(),
                    pageable
            );

        // Return all logs when no filter is supplied
        } else {
            result = auditLogs.findAll(pageable);
        }

        return result.map(this::toView);
    }

    // Get one audit log by ID
    @GetMapping("/{id}")
    public AuditLogView getAuditLog(
            @PathVariable Long id
    ) {
        AuditLog auditLog = auditLogs.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Audit log not found"
                        )
                );

        return toView(auditLog);
    }

    // Check whether a filter has a value
    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    // Convert database entity to API response
    private AuditLogView toView(AuditLog log) {
        return new AuditLogView(
                log.id,
                log.actorUserId,
                log.actorRole,
                log.action,
                log.module,
                log.targetId,
                log.description,
                log.status,
                log.createdAt
        );
    }
}
