package com.medicareconnect.service;

import com.medicareconnect.entity.AccountInvitation;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.AccountInvitationRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.StaffRepository;
import com.medicareconnect.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

@Service
public class AccountInvitationService {

    public record AcceptedInvitation(String role, String staffId) {}

    private static final SecureRandom RANDOM = new SecureRandom();

    private final AccountInvitationRepository invitations;
    private final UserRepository users;
    private final StaffRepository staff;
    private final DoctorRepository doctors;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final List<InvitationMailer> mailers;
    private final long expiryHours;

    public AccountInvitationService(
            AccountInvitationRepository invitations,
            UserRepository users,
            StaffRepository staff,
            DoctorRepository doctors,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            List<InvitationMailer> mailers,
            @Value("${app.invitation.expiry-hours:24}") long expiryHours
    ) {
        this.invitations = invitations;
        this.users = users;
        this.staff = staff;
        this.doctors = doctors;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.mailers = mailers;
        if (expiryHours < 1 || expiryHours > 168) {
            throw new IllegalArgumentException(
                    "Invitation expiry must be between 1 and 168 hours"
            );
        }
        this.expiryHours = expiryHours;
    }

    @Transactional
    public void sendInvitation(User user) {
        if (mailers.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Invitation email delivery is not configured"
            );
        }
        if (user == null || user.id == null || user.enabled == null ||
                user.enabled) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only a pending account can be invited"
            );
        }

        byte[] randomBytes = new byte[32];
        RANDOM.nextBytes(randomBytes);
        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
        Instant expiresAt = Instant.now().plus(expiryHours, ChronoUnit.HOURS);

        AccountInvitation invitation = new AccountInvitation();
        invitation.user = user;
        invitation.tokenHash = hashToken(token);
        invitation.expiresAt = expiresAt;
        invitations.save(invitation);

        mailers.get(0).sendInvitation(user.email, token, expiresAt);
        auditLogService.logWithStatus(
                "INVITE",
                "USER",
                user.id,
                "One-time account invitation sent",
                "SUCCESS"
        );
    }

    @Transactional
    public AcceptedInvitation acceptInvitation(
            String rawToken,
            String newPassword
    ) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invitation token is required"
            );
        }
        if (newPassword == null || newPassword.length() < 12 ||
                newPassword.length() > 128) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain 12 to 128 characters"
            );
        }

        AccountInvitation invitation = invitations
                .findByTokenHashForUpdate(hashToken(rawToken.trim()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.GONE,
                        "Invitation is invalid or expired"
                ));
        Instant now = Instant.now();
        if (invitation.acceptedAt != null ||
                !invitation.expiresAt.isAfter(now) ||
                !Boolean.FALSE.equals(invitation.user.enabled)) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Invitation is invalid or expired"
            );
        }

        User user = invitation.user;
        user.passwordHash = passwordEncoder.encode(newPassword);
        user.enabled = true;

        if (user.role != User.Role.PATIENT) {
            Staff profile = staff.findByUserId(user.id)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Staff profile is missing"
                    ));
            profile.active = true;
            staff.save(profile);

            doctors.findByUserId(user.id).ifPresent(doctor -> {
                doctor.active = true;
                doctors.save(doctor);
            });
        }

        users.save(user);
        invitation.acceptedAt = now;
        invitations.save(invitation);
        auditLogService.logWithStatus(
                "ACCEPT_INVITATION",
                "USER",
                user.id,
                "Account invitation accepted",
                "SUCCESS"
        );
        return new AcceptedInvitation(
                user.role.name(),
                user.staffId
        );
    }

    private String hashToken(String token) {
        try {
            byte[] digest = MessageDigest
                    .getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                    "SHA-256 is required to store invitation tokens",
                    exception
            );
        }
    }
}
