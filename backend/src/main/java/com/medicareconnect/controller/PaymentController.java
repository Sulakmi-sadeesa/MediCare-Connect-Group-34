// Used to view payment records and allow administrators to update payment statuses.
// A real online payment gateway has not been integrated yet.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

    public PaymentController(
            PaymentRepository payments,
            PatientRepository patients,
            AppointmentRepository appointments) {

        this.payments = payments;
        this.patients = patients;
        this.appointments = appointments;
    }

    public record PaymentView(
            Long id,
            Long patientId,
            Long appointmentId,
            BigDecimal amount,
            String currency,
            String status,
            LocalDateTime createdAt,
            LocalDateTime paidAt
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

    @PostMapping({"/api/admin/payments", "/api/reception/payments"})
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

    @PatchMapping({"/api/admin/payments/{id}/status", "/api/reception/payments/{id}/status"})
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

        if (request.status() == Payment.Status.PAID &&
                (request.transactionReference() == null ||
                 request.transactionReference().isBlank())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transaction reference required"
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

        return new PaymentView(
                payment.id,
                payment.patient.id,
                appointmentId,
                payment.amount,
                payment.currency,
                payment.status.name(),
                payment.createdAt,
                payment.paidAt
        );
    }
}
