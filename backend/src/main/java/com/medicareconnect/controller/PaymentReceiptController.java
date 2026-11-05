package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/receipts")
public class PaymentReceiptController {

    private final PaymentRepository payments;
    private final StaffRepository staff;

    public PaymentReceiptController(
            PaymentRepository payments,
            StaffRepository staff
    ) {
        this.payments = payments;
        this.staff = staff;
    }

    public record ReceiptView(
            String receiptNumber,
            Long paymentId,
            Long patientId,
            String patientName,
            Long appointmentId,
            BigDecimal amount,
            String currency,
            String paymentStatus,
            String transactionReference,
            LocalDateTime paidAt
    ) {}

    // Get a receipt for a completed payment
    @GetMapping("/{paymentId}")
    @Transactional(readOnly = true)
    public ReceiptView getReceipt(
            @PathVariable Long paymentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = getUserId(jwt);

        Payment payment = payments.findById(paymentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Payment not found"
                        )
                );

        // Check whether the user owns this payment
        boolean patientOwner =
                payment.patient.user.id.equals(userId);

        // Admin or receptionist can access receipts
        boolean authorizedStaff = staff.findByUserId(userId)
                .filter(s -> s.active)
                .map(s ->
                        s.user.role == User.Role.ADMIN ||
                        s.user.role == User.Role.RECEPTIONIST
                )
                .orElse(false);

        if (!patientOwner && !authorizedStaff) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized to view this receipt"
            );
        }

        // Only paid payments have receipts
        if (payment.status != Payment.Status.PAID) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Receipt is available only for paid payments"
            );
        }

        return new ReceiptView(
                "MCC-" + String.format("%08d", payment.id),
                payment.id,
                payment.patient.id,
                payment.patient.user.fullName,
                payment.appointment == null
                        ? null : payment.appointment.id,
                payment.amount,
                payment.currency,
                payment.status.name(),
                payment.transactionReference,
                payment.paidAt
        );
    }

    // Get logged-in user ID from JWT
    private Long getUserId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        try {
            return Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid token"
            );
        }
    }
}
