package com.medicareconnect.service;

import com.medicareconnect.entity.EmailPasswordReset;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.EmailPasswordResetRepository;
import com.medicareconnect.repository.UserRepository;

import java.time.Instant;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
public class EmailPasswordResetService {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    EmailPasswordResetService.class
            );

    private final UserRepository users;

    private final EmailPasswordResetRepository resets;

    private final PasswordEncoder encoder;

    private final EmailService mail;

    private final SecureRandom random = new SecureRandom();

    public EmailPasswordResetService(
            UserRepository users,
            EmailPasswordResetRepository resets,
            PasswordEncoder encoder,
            EmailService mail
    ) {
        this.users = users;
        this.resets = resets;
        this.encoder = encoder;
        this.mail = mail;
    }

    // Find an enabled patient account
    private User account(String email) {

        return users.lockPatientEmail(email.trim())

                .filter(user ->
                        user.role == User.Role.PATIENT
                        && !Boolean.FALSE.equals(user.enabled)
                )

                .orElse(null);
    }

    private ResponseStatusException invalid() {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid or expired verification code or reset session."
        );
    }

    // Generate and send OTP
    @Transactional
    public void request(String email) {

        logger.info("Password reset request received.");

        mail.check();

        User user = account(email);

        if (user == null) {

            logger.warn(
                    "OTP not sent: No enabled patient account found."
            );

            return;
        }

        logger.info("Patient account found.");

        Instant now = Instant.now();

        EmailPasswordReset reset = resets.findById(user.id)
                .orElseGet(EmailPasswordReset::new);

        // Resend cooldown: 60 seconds
        if (reset.sentAt != null
                && now.isBefore(
                        reset.sentAt.plusSeconds(60)
                )) {

            logger.warn(
                    "OTP not sent: Resend cooldown is active."
            );

            return;
        }

        // Rate limit window: 15 minutes
        if (reset.windowStart == null
                || !now.isBefore(
                        reset.windowStart.plusSeconds(900)
                )) {

            reset.windowStart = now;
            reset.sends = 0;
        }

        // Maximum 5 requests per window
        if (reset.sends >= 5) {

            logger.warn(
                    "OTP not sent: Request limit reached."
            );

            return;
        }

        // Generate a secure six-digit OTP
        String otp = String.format(
                Locale.ROOT,
                "%06d",
                random.nextInt(1000000)
        );

        reset.userId = user.id;

        // Store only the hashed OTP
        reset.hash = encoder.encode(otp);

        reset.expiresAt = now.plusSeconds(300);

        reset.sentAt = now;

        reset.attempts = 0;

        reset.sends++;

        reset.verified = false;

        reset.consumed = false;

        resets.save(reset);

        logger.info(
                "OTP generated and saved securely."
        );

        try {

            logger.info(
                    "Sending OTP through Brevo API."
            );

            mail.send(user.email, otp);

            logger.info(
                    "OTP email accepted by Brevo."
            );

        } catch (ResponseStatusException e) {

            reset.consumed = true;

            resets.save(reset);

            logger.error(
                    "OTP email sending failed. Status: {}",
                    e.getStatusCode()
            );
        }
    }

    // Verify OTP and generate reset authorization
    @Transactional(
            noRollbackFor = ResponseStatusException.class
    )
    public String verify(String email, String otp) {

        User user = account(email);

        if (user == null) {

            throw invalid();
        }

        EmailPasswordReset reset = resets.findById(user.id)
                .orElseThrow(this::invalid);

        if (reset.consumed
                || reset.verified
                || reset.attempts >= 5
                || !reset.expiresAt.isAfter(Instant.now())) {

            throw invalid();
        }

        // Verify hashed OTP
        if (!encoder.matches(otp, reset.hash)) {

            reset.attempts++;

            if (reset.attempts >= 5) {

                reset.consumed = true;
            }

            resets.save(reset);

            throw invalid();
        }

        // Generate secure 256-bit reset token
        byte[] bytes = new byte[32];

        random.nextBytes(bytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        // Replace OTP hash with reset token hash
        reset.hash = encoder.encode(token);

        reset.verified = true;

        reset.expiresAt = Instant.now().plusSeconds(300);

        resets.save(reset);

        logger.info("OTP verified successfully.");

        return token;
    }

    // Reset password using verified authorization
    @Transactional
    public void reset(
            String email,
            String token,
            String password
    ) {

        if (password == null
                || password.length() < 8
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters "
                    + "and at most 72 UTF-8 bytes."
            );
        }

        User user = account(email);

        if (user == null) {

            throw invalid();
        }

        EmailPasswordReset reset = resets.findById(user.id)
                .orElseThrow(this::invalid);

        // Verify reset authorization
        if (reset.consumed
                || !reset.verified
                || !reset.expiresAt.isAfter(Instant.now())
                || !encoder.matches(token, reset.hash)) {

            throw invalid();
        }

        // Update password using BCrypt
        user.passwordHash = encoder.encode(password);

        // Prevent token reuse
        reset.consumed = true;

        users.save(user);

        resets.save(reset);

        logger.info("Patient password reset successfully.");
    }
}