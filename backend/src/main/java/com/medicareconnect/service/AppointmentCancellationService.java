package com.medicareconnect.service;

import com.medicareconnect.entity.Appointment;
import com.medicareconnect.entity.Payment;
import com.medicareconnect.repository.AppointmentRepository;
import com.medicareconnect.repository.PaymentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AppointmentCancellationService {

    private final AppointmentRepository appointments;
    private final PaymentRepository payments;

    public AppointmentCancellationService(
            AppointmentRepository appointments,
            PaymentRepository payments) {

        this.appointments = appointments;
        this.payments = payments;
    }

    // Cancel appointment and adjust associated payments
    @Transactional
    public Appointment cancelAppointment(Long appointmentId) {

        Appointment appointment = appointments
                .findByIdForUpdate(appointmentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        if (appointment.status == Appointment.Status.COMPLETED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Completed appointments cannot be cancelled"
            );
        }

        List<Payment> appointmentPayments = payments
                .findByAppointmentIdForUpdate(appointmentId);

        for (Payment payment : appointmentPayments) {

            payment.cancelForAppointment();
        }

        payments.saveAll(appointmentPayments);

        appointment.status = Appointment.Status.CANCELLED;

        return appointments.save(appointment);
    }
}