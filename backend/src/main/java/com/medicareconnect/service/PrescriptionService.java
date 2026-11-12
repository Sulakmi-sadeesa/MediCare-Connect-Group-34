// Important: Receiving a doctorId from the frontend does not prove that the prescription was issued by that doctor.
// In a production system, the doctor's identity must be verified using the authenticated doctor's identity.

package com.medicareconnect.service;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PrescriptionService {

    private final PrescriptionRepository prescriptions;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public PrescriptionService(
            PrescriptionRepository prescriptions,
            PatientRepository patients,
            DoctorRepository doctors) {

        this.prescriptions = prescriptions;
        this.patients = patients;
        this.doctors = doctors;
    }

    public record PrescriptionView(
            Long id,
            Long patientId,
            String doctorName,
            String instructions,
            LocalDateTime createdAt
    ) {}

    public record NewPrescription(
            Long patientId,
            Long doctorId,
            String instructions
    ) {}

    @Transactional(readOnly = true)
    public List<PrescriptionView> myPrescriptions(Long userId) {

        return prescriptions
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public PrescriptionView createPrescription(
            NewPrescription request) {

        if (request.patientId() == null ||
                request.doctorId() == null ||
                request.instructions() == null ||
                request.instructions().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid prescription details"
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

        Doctor doctor = doctors
                .findById(request.doctorId())
                .filter(d -> d.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Active doctor not found"
                        )
                );

        Prescription prescription = new Prescription();
        prescription.patient = patient;
        prescription.doctor = doctor;
        prescription.instructions = request.instructions();
        prescription.createdAt = LocalDateTime.now();

        return toView(prescriptions.save(prescription));
    }

    private PrescriptionView toView(
            Prescription prescription) {

        return new PrescriptionView(
                prescription.id,
                prescription.patient.id,
                prescription.doctor.name,
                prescription.instructions,
                prescription.createdAt
        );
    }
}
