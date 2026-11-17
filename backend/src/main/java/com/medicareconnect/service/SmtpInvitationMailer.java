package com.medicareconnect.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

@Component
@ConditionalOnProperty(
        name = "app.invitation.mail.enabled",
        havingValue = "true"
)
public class SmtpInvitationMailer implements InvitationMailer {

    private final JavaMailSender mailSender;
    private final String smtpHost;
    private final String fromAddress;
    private final String acceptUrl;

    public SmtpInvitationMailer(
            JavaMailSender mailSender,
            @Value("${spring.mail.host:}") String smtpHost,
            @Value("${app.invitation.from:}") String fromAddress,
            @Value("${app.invitation.accept-url:}") String acceptUrl
    ) {
        this.mailSender = mailSender;
        this.smtpHost = smtpHost;
        this.fromAddress = fromAddress;
        this.acceptUrl = acceptUrl;
    }

    @Override
    public void sendInvitation(
            String recipient,
            String token,
            Instant expiresAt
    ) {
        if (smtpHost == null || smtpHost.isBlank() ||
                fromAddress == null || fromAddress.isBlank() ||
                acceptUrl == null || acceptUrl.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Invitation email delivery is not fully configured"
            );
        }

        String separator = acceptUrl.contains("?") ? "&" : "?";
        String link = acceptUrl + separator + "token=" +
                URLEncoder.encode(token, StandardCharsets.UTF_8);
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(recipient);
        message.setSubject("MediCare Connect account setup");
        message.setText("""
                A MediCare Connect account has been created for this email address.

                Set your password using this one-time link:
                %s

                This link expires at %s and can be used once. If you did not expect
                this message, contact the clinic and do not forward the link.
                """.formatted(link, expiresAt));

        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Invitation email could not be delivered",
                    exception
            );
        }
    }
}
