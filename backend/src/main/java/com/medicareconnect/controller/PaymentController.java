// Patient payments, verified PayHere callbacks, and administrative payment operations.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;
import com.medicareconnect.service.PayHereService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
public class PaymentController {

    private final PaymentRepository payments;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final PayHereService payHere;
    private final AuditLogService auditLogService;

    public PaymentController(
            PaymentRepository payments,
            PatientRepository patients,
            AppointmentRepository appointments,
            PayHereService payHere,
            AuditLogService auditLogService) {

        this.payments = payments;
        this.patients = patients;
        this.appointments = appointments;
        this.payHere = payHere;
        this.auditLogService = auditLogService;
    }

    public record PaymentView(
            Long id,
            Long patientId,
            Long appointmentId,
            BigDecimal amount,
            String currency,
            String status,
            LocalDateTime createdAt,
            LocalDateTime paidAt,
            String transactionReference
    ) {}

    public record NewPayment(
            @NotNull Long patientId,
            Long appointmentId,
            @NotNull @DecimalMin("0.01") BigDecimal amount
    ) {}

    public record StatusUpdate(
            @NotNull Payment.Status status,
            String transactionReference
    ) {}

    public record PayHereRequest(
            @NotBlank @Size(max = 255) String address,
            @NotBlank @Size(max = 100) String city
    ) {}

    public record PayHereCheckout(
            String checkoutUrl,
            Map<String, String> fields
    ) {}

    @GetMapping("/api/payments/me")
    public List<PaymentView> myPayments(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        return payments
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @PostMapping("/api/payments/{id}/payhere")
    @Transactional
    public PayHereCheckout createPayHereCheckout(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PayHereRequest request
    ) {
        if (!payHere.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "PayHere is not configured with merchant credentials and a public HTTPS notification URL"
            );
        }

        Payment payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment not found"
                ));
        Long userId = Long.valueOf(jwt.getSubject());
        if (!payment.patient.user.id.equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not your payment"
            );
        }
        if (payment.status != Payment.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending payments can be sent to PayHere"
            );
        }
        if (payment.transactionReference != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A payment attempt is already in progress or has a recorded transaction"
            );
        }
        if (!"LKR".equalsIgnoreCase(payment.currency)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "PayHere checkout currently supports LKR invoices only"
            );
        }

        User customer = payment.patient.user;
        if (customer.email == null
                || !customer.email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
                || customer.phone == null
                || !customer.phone.matches("^\\+?[0-9\\s()-]{8,20}$")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid email and phone number are required for online payment"
            );
        }

        payment.transactionReference = PayHereService.checkoutMarker(payment.id);
        payments.save(payment);

        return new PayHereCheckout(
                payHere.getCheckoutUrl(),
                payHere.createCheckoutFields(
                        payment,
                        request.address(),
                        request.city()
                )
        );
    }

    @PostMapping("/api/payments/payhere/notify")
    @Transactional
    public ResponseEntity<Map<String, Boolean>> receivePayHereNotification(
            @RequestParam Map<String, String> parameters
    ) {
        if (!payHere.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "PayHere notification handling is not configured"
            );
        }
        if (!payHere.isValidNotification(parameters)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid PayHere notification signature"
            );
        }

        Long paymentId = payHere.paymentIdFromOrderId(parameters.get("order_id"));
        if (paymentId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PayHere order reference"
            );
        }

        Payment payment = payments.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment not found"
                ));

        BigDecimal notifiedAmount;
        int statusCode;
        try {
            notifiedAmount = new BigDecimal(parameters.get("payhere_amount"));
            statusCode = Integer.parseInt(parameters.get("status_code"));
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PayHere amount or status"
            );
        }
        String notifiedCurrency = parameters.get("payhere_currency");
        if (payment.amount.compareTo(notifiedAmount) != 0
                || !payment.currency.equalsIgnoreCase(notifiedCurrency)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "PayHere amount or currency does not match the invoice"
            );
        }

        String providerPaymentId = parameters.get("payment_id");
        String checkoutMarker = PayHereService.checkoutMarker(payment.id);
        boolean changed = false;
        if (statusCode == 2) {
            if (providerPaymentId == null || providerPaymentId.isBlank()
                    || providerPaymentId.length() > 200) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "PayHere payment reference is missing"
                );
            }
            String reference = "PAYHERE-" + providerPaymentId.trim();
            if (payment.status == Payment.Status.PENDING
                    && checkoutMarker.equals(payment.transactionReference)) {
                payment.status = Payment.Status.PAID;
                payment.paidAt = LocalDateTime.now();
                payment.transactionReference = reference;
                changed = true;
            } else if (payment.status == Payment.Status.PAID
                    && reference.equals(payment.transactionReference)) {
                return ResponseEntity.ok(Map.of("received", true));
            }
        } else if ((statusCode == -1 || statusCode == -2)
                && payment.status == Payment.Status.PENDING
                && checkoutMarker.equals(payment.transactionReference)) {
            payment.status = Payment.Status.FAILED;
            changed = true;
        } else if (statusCode == -3
                && payment.status == Payment.Status.PAID) {
            payment.status = Payment.Status.REFUNDED;
            changed = true;
        } else if (statusCode != 0 && statusCode != -1
                && statusCode != -2 && statusCode != -3) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported PayHere payment status"
            );
        }

        if (changed) {
            payments.save(payment);
            auditLogService.logWithStatus(
                    "PAYHERE_CALLBACK",
                    "PAYMENT",
                    payment.id,
                    "Verified PayHere status " + statusCode
                            + " for payment " + payment.id,
                    "SUCCESS"
            );
        }
        return ResponseEntity.ok(Map.of("received", true));
    }

    @PostMapping("/api/admin/payments")
    public ResponseEntity<PaymentView> createPayment(
            @Valid @RequestBody NewPayment request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        Appointment appointment = null;

        if (request.appointmentId() != null) {
            appointment = appointments
                    .findById(request.appointmentId())
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Appointment not found"
                            )
                    );

            if (!appointment.patient.id.equals(patient.id)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belong to patient"
                );
            }
        }

        Payment payment = new Payment();
        payment.patient = patient;
        payment.appointment = appointment;
        payment.amount = request.amount();
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payment.createdAt = LocalDateTime.now();

        payments.save(payment);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toView(payment));
    }

    @PatchMapping("/api/admin/payments/{id}/status")
    public PaymentView updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdate request) {

        Payment payment = payments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Payment not found"
                        )
                );

        if (payment.status != Payment.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment is no longer pending"
            );
        }

        if (request.status() == Payment.Status.PAID) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment confirmation is not available; payments cannot be marked paid manually"
            );
        }

        payment.status = request.status();
        payment.transactionReference =
                request.transactionReference();

        if (payment.status == Payment.Status.PAID) {
            payment.paidAt = LocalDateTime.now();
        }

        payments.save(payment);

        return toView(payment);
    }

    private PaymentView toView(Payment payment) {

        Long appointmentId = payment.appointment == null
                ? null
                : payment.appointment.id;
        String transactionReference = payment.transactionReference;
        if (transactionReference != null
                && transactionReference.startsWith("PAYHERE-ORDER-")) {
            transactionReference = null;
        }

        return new PaymentView(
                payment.id,
                payment.patient.id,
                appointmentId,
                payment.amount,
                payment.currency,
                payment.status.name(),
                payment.createdAt,
                payment.paidAt,
                transactionReference
        );
    }
}
