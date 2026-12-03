package com.medicareconnect.service;
// Allows patients to view and update their profiles.
// The userId must be obtained from the authenticated JWT token.
package com.medicareconnect.service;

import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.PatientRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
public class PatientService {

    private final PatientRepository patients;

    public PatientService(PatientRepository patients) {
        this.patients = patients;
    }

    public record PatientView(
            Long id,
            String fullName,
            String email,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address
    ) {}

    public record PatientUpdate(
            LocalDate dateOfBirth,
            String gender,
            String address
    ) {}

    // Get current patient's profile
    @Transactional(readOnly = true)
    public PatientView getProfile(Long userId) {

        Patient patient = findByUserId(userId);

        return toView(patient);
    }

    // Update current patient's profile
    @Transactional
    public PatientView updateProfile(
            Long userId,
            PatientUpdate request) {

        Patient patient = findByUserId(userId);

        patient.dateOfBirth = request.dateOfBirth();
        patient.gender = request.gender();
        patient.address = request.address();

        return toView(patients.save(patient));
    }

    private Patient findByUserId(Long userId) {

        return patients.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );
    }

    private PatientView toView(Patient patient) {

        return new PatientView(
                patient.id,
                patient.user.fullName,
                patient.user.email,
                patient.user.phone,
                patient.dateOfBirth,
                patient.gender,
                patient.address
        );
    }
}
