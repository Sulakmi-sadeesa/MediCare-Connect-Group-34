package com.medicareconnect.service;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.PatientQr;
import com.medicareconnect.repository.PatientQrRepository;
import com.medicareconnect.repository.PatientRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.UUID;

@Service
public class QrService {

    private final PatientQrRepository qrRepository;
    private final PatientRepository patientRepository;

    public QrService(
            PatientQrRepository qrRepository,
            PatientRepository patientRepository) {

        this.qrRepository = qrRepository;
        this.patientRepository = patientRepository;
    }

    // Get an existing QR token or create a new one
    @Transactional
    public String getOrCreateQrToken(Long userId) {

        Patient patient = patientRepository
                .findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Patient account required"
                        )
                );

        // Return existing QR token
        return qrRepository.findByPatientId(patient.id)
                .map(qr -> qr.qrToken)
                .orElseGet(() -> createQrToken(patient));
    }

    // Generate and save a unique random QR token
    private String createQrToken(Patient patient) {

        String token;

        do {
            token = UUID.randomUUID().toString();
        } while (qrRepository.existsByQrToken(token));

        PatientQr qr = new PatientQr();
        qr.patient = patient;
        qr.qrToken = token;

        return qrRepository.save(qr).qrToken;
    }
}
