package com.medicareconnect.controller;

import com.medicareconnect.entity.Staff;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.StaffRepository;
import com.medicareconnect.repository.UserRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.service.AuditLogService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin/staff")
public class StaffArchiveController {

    private final StaffRepository staff;
    private final UserRepository users;
    private final DoctorRepository doctors;
    private final AuditLogService auditLogService;

    public StaffArchiveController(
            StaffRepository staff,
            UserRepository users,
            DoctorRepository doctors,
            AuditLogService auditLogService) {

        this.staff = staff;
        this.users = users;
        this.doctors = doctors;
        this.auditLogService = auditLogService;
    }

    public record ArchiveRequest(
            @NotBlank
            @Size(max = 1000)
            String reason
    ) {}

    // Archive staff account

    @PatchMapping("/{id}/archive")
    @Transactional
    public Map<String, Object> archiveStaff(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ArchiveRequest request) {

        Staff profile = findStaff(id);

        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        if (String.valueOf(profile.user.id)
                .equals(jwt.getSubject())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot remove your own account"
            );
        }

        if (profile.archived) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff member is already archived"
            );
        }

        profile.archived = true;
        profile.active = false;
        profile.archivedAt = LocalDateTime.now();
        profile.archiveReason = request.reason().trim();
        profile.restoredAt = null;

        profile.user.enabled = false;

        users.save(profile.user);
        staff.save(profile);

        doctors.findByUserId(profile.user.id)
                .ifPresent(doctor -> {
                    doctor.active = false;
                    doctors.save(doctor);
                });

        auditLogService.logWithStatus(
                "ARCHIVE",
                "STAFF",
                profile.id,
                "Archived staff member " +
                        profile.user.staffId +
                        ". Reason: " + profile.archiveReason,
                "SUCCESS"
        );

        Map<String, Object> result = toView(profile);

        result.put(
                "message",
                "Staff member moved to Former Staff successfully"
        );

        return result;
    }

    // Load former staff

    @GetMapping("/archived")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listArchivedStaff() {

        return staff.findAll()
                .stream()
                .filter(profile -> profile.archived)
                .map(this::toView)
                .toList();
    }

    // Restore former staff

    @PatchMapping("/{id}/restore")
    @Transactional
    public Map<String, Object> restoreStaff(
            @PathVariable Long id) {

        Staff profile = findStaff(id);

        if (!profile.archived) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff member is not archived"
            );
        }

        profile.archived = false;
        profile.active = false;
        profile.restoredAt = LocalDateTime.now();

        // Keep account disabled until admin reviews it

        profile.user.enabled = false;

        users.save(profile.user);
        staff.save(profile);

        doctors.findByUserId(profile.user.id)
                .ifPresent(doctor -> {
                    doctor.active = false;
                    doctors.save(doctor);
                });

        auditLogService.logWithStatus(
                "RESTORE",
                "STAFF",
                profile.id,
                "Restored staff member " +
                        profile.user.staffId,
                "SUCCESS"
        );

        Map<String, Object> result = toView(profile);

        result.put(
                "message",
                "Staff restored. Review and activate the account before login."
        );

        return result;
    }

    // Find staff member

    private Staff findStaff(Long id) {

        return staff.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Staff member not found"
                        )
                );
    }

    // Convert staff information

    private Map<String, Object> toView(Staff profile) {

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("id", profile.id);
        result.put("userId", profile.user.id);
        result.put("staffId", profile.user.staffId);
        result.put("fullName", profile.user.fullName);
        result.put("email", profile.user.email);
        result.put("phone", profile.user.phone);
        result.put("role", profile.user.role.name());
        result.put("department", profile.department);
        result.put("designation", profile.designation);
        result.put("active", profile.active);
        result.put("enabled", profile.user.enabled);
        result.put("archived", profile.archived);
        result.put("archivedAt", profile.archivedAt);
        result.put("archiveReason", profile.archiveReason);
        result.put("restoredAt", profile.restoredAt);

        result.put(
                "status",
                profile.archived
                        ? "Former Staff"
                        : profile.active
                            ? "Active"
                            : "Inactive"
        );

        return result;
    }
}