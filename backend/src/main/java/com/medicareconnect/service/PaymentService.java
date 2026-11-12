// The markPaid() method should only be called after receiving verified payment confirmation.
// Having a transaction reference alone is not proof that a real payment has been made.

package com.medicareconnect.service;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentService {

    private final PaymentRepository payments;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;

    public PaymentService(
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
            Long patientId,
            Long appointmentId,
            BigDecimal amount
    ) {}

    @Transactional(readOnly = true)
    public List<PaymentView> myPayments(Long userId) {

        return payments
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public PaymentView createPayment(NewPayment request) {

        if (request.patientId() == null ||
                request.amount() == null ||
                request.amount().compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid patient and amount required"
            );
        }

        Patient patient = patients
                .findById(request.patientId())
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

        return toView(payments.save(payment));
    }

    // For a verified payment confirmation only
    @Transactional
    public PaymentView markPaid(
            Long paymentId,
            String transactionReference) {

        if (transactionReference == null ||
                transactionReference.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transaction reference required"
            );
        }

        Payment payment = payments
                .findById(paymentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Payment not found"
                        )
                );

        if (payment.status != Payment.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment is not pending"
            );
        }

        payment.status = Payment.Status.PAID;
        payment.transactionReference = transactionReference;
        payment.paidAt = LocalDateTime.now();

        return toView(payments.save(payment));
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
