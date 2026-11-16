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

    // Download text receipt file
    @GetMapping("/{paymentId}/download")
    @Transactional(readOnly = true)
    public ResponseEntity<org.springframework.core.io.Resource> downloadReceipt(
            @PathVariable Long paymentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        ReceiptView receipt = getReceipt(paymentId, jwt);
        String text = "========================================================\n" +
                "               WADDUWA CLINIC (PVT) LTD\n" +
                "              OFFICIAL PAYMENT RECEIPT\n" +
                "========================================================\n\n" +
                "Receipt No      : " + receipt.receiptNumber() + "\n" +
                "Payment ID      : #" + receipt.paymentId() + "\n" +
                "Date & Time     : " + receipt.paidAt() + "\n" +
                "Transaction Ref : " + receipt.transactionReference() + "\n" +
                "Status          : " + receipt.paymentStatus() + "\n\n" +
                "------------------ PATIENT INFORMATION -----------------\n" +
                "Patient ID      : " + receipt.patientId() + "\n" +
                "Patient Name    : " + receipt.patientName() + "\n" +
                (receipt.appointmentId() != null ? "Appointment Ref : #" + receipt.appointmentId() + "\n" : "") +
                "\n------------------ PAYMENT SUMMARY ---------------------\n" +
                "Description     : Medical Consultation / Clinic Service\n" +
                "Total Amount    : " + receipt.currency() + " " + receipt.amount() + "\n" +
                "Payment Mode    : Electronic / Counter Verified\n\n" +
                "========================================================\n" +
                " Thank you for choosing Wadduwa Clinic Smart Healthcare!\n" +
                "========================================================\n";

        byte[] bytes = text.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        org.springframework.core.io.ByteArrayResource res = new org.springframework.core.io.ByteArrayResource(bytes);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"receipt-" + receipt.receiptNumber() + ".txt\"")
                .contentType(MediaType.TEXT_PLAIN)
                .contentLength(bytes.length)
                .body(res);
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
