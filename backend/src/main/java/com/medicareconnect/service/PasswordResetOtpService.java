package com.medicareconnect.service;

import com.medicareconnect.entity.PasswordResetOtpChallenge;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.PasswordResetOtpChallengeRepository;
import com.medicareconnect.repository.PatientRepository;
import com.medicareconnect.repository.UserRepository;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordResetOtpService {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(PasswordResetOtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int OTP_LENGTH = 6;
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int MAX_RESENDS = 3;
    private static final int RESEND_WAIT_SECONDS = 60;
    private static final int MAX_CHALLENGES_PER_WINDOW = 5;
    private static final Duration CHALLENGE_WINDOW = Duration.ofMinutes(15);
    private static final String GENERIC_MESSAGE =
            "If the account is registered, a verification code will be sent to its registered contact method.";

    private final PasswordResetOtpChallengeRepository challenges;
    private final UserRepository users;
    private final PatientRepository patients;
    private final PasswordEncoder passwordEncoder;
    private final SmsSender smsSender;
    private final EmailService emailService;
    private final long expirySeconds;

    public PasswordResetOtpService(
            PasswordResetOtpChallengeRepository challenges,
            UserRepository users,
            PatientRepository patients,
            PasswordEncoder passwordEncoder,
            SmsSender smsSender,
            EmailService emailService,
            @Value("${app.auth.password-reset-otp.expiry-seconds:300}")
            long expirySeconds
    ) {
        this.challenges = challenges;
        this.users = users;
        this.patients = patients;
        this.passwordEncoder = passwordEncoder;
        this.smsSender = smsSender;
        this.emailService = emailService;
        if (expirySeconds < 60 || expirySeconds > 900) {
            throw new IllegalArgumentException(
                    "Password reset OTP expiry must be between 60 and 900 seconds"
            );
        }
        this.expirySeconds = expirySeconds;
    }

    public record RequestResult(
            String challengeId,
            long expiresInSeconds,
            String message
    ) {}

    public record ResendResult(
            String maskedDestination,
            long expiresInSeconds,
            String message
    ) {}

    public record VerifiedReset(String resetToken, long expiresInSeconds) {}

    @Transactional
    public RequestResult request(String identifier, boolean staffAccount) {
        if (staffAccount) {
            emailService.check();
        } else if (!smsSender.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SMS delivery is not configured."
            );
        }

        User user = findAccount(identifier, staffAccount).orElse(null);
        if (user == null || Boolean.FALSE.equals(user.enabled)) {
            return genericRequestResult(UUID.randomUUID().toString());
        }

        try {
            PasswordResetOtpChallenge challenge = issue(user);
            return genericRequestResult(challenge.id);
        } catch (ResponseStatusException exception) {
            LOGGER.warn("Password reset OTP could not be issued: {}", exception.getReason());
            return genericRequestResult(UUID.randomUUID().toString());
        }
    }

    @Transactional
    public ResendResult resend(String challengeId) {
        PasswordResetOtpChallenge challenge = challenges
                .findByIdForUpdate(challengeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.GONE,
                        "Verification session is invalid or expired."
                ));
        Instant now = Instant.now();

        if (challenge.consumedAt != null
                || challenge.verifiedAt != null
                || !challenge.expiresAt.isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Verification session is invalid or expired."
            );
        }
        if (challenge.resendCount >= MAX_RESENDS) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "The maximum number of code resends has been reached."
            );
        }
        if (Duration.between(challenge.lastSentAt, now).getSeconds()
                < RESEND_WAIT_SECONDS) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another code."
            );
        }

        String code = generateCode();
        challenge.codeHash = passwordEncoder.encode(code);
        challenge.lastSentAt = now;
        challenge.expiresAt = now.plusSeconds(expirySeconds);
        challenge.resendCount++;
        challenges.saveAndFlush(challenge);

        String maskedDestination;
        if (challenge.user.role == User.Role.PATIENT) {
            smsSender.send(
                    normalizePhone(challenge.user.phone),
                    smsMessage(code)
            );
            maskedDestination = maskPhone(challenge.user.phone);
        } else {
            emailService.send(challenge.user.email, code);
            maskedDestination = maskEmail(challenge.user.email);
        }
        return new ResendResult(
                maskedDestination,
                expirySeconds,
                "A new verification code has been sent."
        );
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public VerifiedReset verifyCode(
            String challengeId,
            String code
    ) {
        PasswordResetOtpChallenge challenge = challenges
                .findByIdForUpdate(challengeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid verification code or session."
                ));
        Instant now = Instant.now();

        if (challenge.consumedAt != null || challenge.verifiedAt != null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid verification code or session."
            );
        }
        if (!challenge.expiresAt.isAfter(now)) {
            challenge.consumedAt = now;
            challenges.save(challenge);
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Verification code expired. Request a new code."
            );
        }
        if (challenge.failedAttempts >= MAX_FAILED_ATTEMPTS) {
            challenge.consumedAt = now;
            challenges.save(challenge);
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect codes. Request a new code."
            );
        }
        if (code == null || !passwordEncoder.matches(code, challenge.codeHash)) {
            challenge.failedAttempts++;
            if (challenge.failedAttempts >= MAX_FAILED_ATTEMPTS) {
                challenge.consumedAt = now;
            }
            challenges.save(challenge);
            throw new ResponseStatusException(
                    challenge.failedAttempts >= MAX_FAILED_ATTEMPTS
                            ? HttpStatus.TOO_MANY_REQUESTS
                            : HttpStatus.UNAUTHORIZED,
                    challenge.failedAttempts >= MAX_FAILED_ATTEMPTS
                            ? "Too many incorrect codes. Request a new code."
                            : "Invalid verification code."
            );
        }

        String resetToken = UUID.randomUUID().toString();
        challenge.codeHash = passwordEncoder.encode(resetToken);
        challenge.verifiedAt = now;
        challenge.expiresAt = now.plusSeconds(300);
        challenges.save(challenge);
        return new VerifiedReset(resetToken, 300);
    }

    @Transactional
    public void completeReset(
            String challengeId,
            String resetToken,
            String newPassword
    ) {
        PasswordResetOtpChallenge challenge = challenges
                .findByIdForUpdate(challengeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid or expired password reset session."
                ));
        Instant now = Instant.now();
        if (challenge.consumedAt != null
                || challenge.verifiedAt == null
                || !challenge.expiresAt.isAfter(now)
                || resetToken == null
                || !passwordEncoder.matches(resetToken, challenge.codeHash)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired password reset session."
            );
        }

        challenge.user.passwordHash = passwordEncoder.encode(newPassword);
        challenge.consumedAt = now;
        users.save(challenge.user);
        challenges.save(challenge);
    }

    private PasswordResetOtpChallenge issue(User user) {
        String normalizedPhone = user.role == User.Role.PATIENT
                ? normalizePhone(user.phone)
                : null;
        Instant now = Instant.now();

        List<PasswordResetOtpChallenge> active =
                challenges.findActiveByUserIdForUpdate(user.id, now);
        if (!active.isEmpty()
                && Duration.between(active.get(0).lastSentAt, now).getSeconds()
                < RESEND_WAIT_SECONDS) {
            return active.get(0);
        }
        for (PasswordResetOtpChallenge existing : active) {
            existing.consumedAt = now;
            challenges.save(existing);
        }

        if (challenges.countByUser_IdAndCreatedAtAfter(
                user.id,
                now.minus(CHALLENGE_WINDOW)
        ) >= MAX_CHALLENGES_PER_WINDOW) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many verification codes requested."
            );
        }

        String code = generateCode();
        PasswordResetOtpChallenge challenge = new PasswordResetOtpChallenge();
        challenge.id = UUID.randomUUID().toString();
        challenge.user = user;
        challenge.codeHash = passwordEncoder.encode(code);
        challenge.createdAt = now;
        challenge.lastSentAt = now;
        challenge.expiresAt = now.plusSeconds(expirySeconds);
        challenge.failedAttempts = 0;
        challenge.resendCount = 0;
        challenges.saveAndFlush(challenge);

        try {
            if (user.role == User.Role.PATIENT) {
                smsSender.send(normalizedPhone, smsMessage(code));
            } else {
                emailService.send(user.email, code);
            }
        } catch (ResponseStatusException exception) {
            challenge.consumedAt = now;
            challenges.save(challenge);
            throw exception;
        }
        return challenge;
    }

    private Optional<User> findAccount(String identifier, boolean staffAccount) {
        if (identifier == null || identifier.isBlank()) {
            return Optional.empty();
        }
        String normalized = identifier.trim();
        Optional<User> user = users.findByEmailIgnoreCase(normalized)
                .or(() -> staffAccount
                        ? users.findByStaffIdIgnoreCase(normalized)
                        : patients.findByPatientIdIgnoreCase(normalized)
                                .map(patient -> patient.user));

        if (user.isEmpty() && !staffAccount) {
            List<User> matchingPatients = users.findByPhoneIgnoreCase(normalized)
                    .stream()
                    .filter(candidate -> candidate.role == User.Role.PATIENT)
                    .toList();
            if (matchingPatients.size() == 1) {
                user = Optional.of(matchingPatients.get(0));
            }
        }

        return user.filter(candidate -> staffAccount
                ? candidate.role != User.Role.PATIENT
                : candidate.role == User.Role.PATIENT);
    }

    private RequestResult genericRequestResult(String challengeId) {
        return new RequestResult(challengeId, expirySeconds, GENERIC_MESSAGE);
    }

    private String smsMessage(String code) {
        return "MediCare Connect password reset code: " + code
                + ". It expires in " + (expirySeconds / 60)
                + " minutes. Do not share this code.";
    }

    private String generateCode() {
        return String.format(
                Locale.ROOT,
                "%0" + OTP_LENGTH + "d",
                RANDOM.nextInt(1_000_000)
        );
    }

    private String maskEmail(String email) {
        if (email == null || email.isBlank()) {
            return "your registered email address";
        }
        int separator = email.indexOf('@');
        if (separator <= 0) {
            return "your registered email address";
        }
        return email.charAt(0) + "***" + email.substring(separator);
    }

    private String normalizePhone(String phone) {
        if (phone == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A registered mobile number is required."
            );
        }
        String digits = phone.replaceAll("\\D", "");
        if (digits.startsWith("0")) {
            digits = "94" + digits.substring(1);
        } else if (digits.startsWith("7")) {
            digits = "94" + digits;
        }
        if (!digits.matches("947\\d{8}")) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A valid Sri Lankan mobile number is required."
            );
        }
        return digits;
    }

    private String maskPhone(String phone) {
        String normalized = normalizePhone(phone);
        return "+94 *** *** " + normalized.substring(normalized.length() - 4);
    }
}
