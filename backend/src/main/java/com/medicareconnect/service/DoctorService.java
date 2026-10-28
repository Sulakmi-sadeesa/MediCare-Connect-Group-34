// Used to manage the doctor list, doctor profiles, and availability status.

package com.medicareconnect.service;

import com.medicareconnect.entity.Doctor;
import com.medicareconnect.repository.DoctorRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DoctorService {

    private final DoctorRepository doctors;

    public DoctorService(DoctorRepository doctors) {
        this.doctors = doctors;
    }

    public record DoctorView(
            Long id,
            String name,
            String specialty,
            String department,
            String room,
            boolean active
    ) {}

    public record DoctorRequest(
            String name,
            String specialty,
            String department,
            String room
    ) {}

    @Transactional(readOnly = true)
    public List<DoctorView> getActiveDoctors() {

        return doctors.findByActiveTrue()
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public DoctorView getDoctor(Long id) {
        return toView(findDoctor(id));
    }

    @Transactional
    public DoctorView createDoctor(DoctorRequest request) {

        if (request.name() == null ||
                request.name().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor name required"
            );
        }

        Doctor doctor = new Doctor();
        doctor.name = request.name().trim();
        doctor.specialty = request.specialty();
        doctor.department = request.department();
        doctor.room = request.room();
        doctor.active = true;

        return toView(doctors.save(doctor));
    }

    @Transactional
    public DoctorView deactivateDoctor(Long id) {

        Doctor doctor = findDoctor(id);
        doctor.active = false;

        return toView(doctors.save(doctor));
    }

    private Doctor findDoctor(Long id) {

        return doctors.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Doctor not found"
                        )
                );
    }

    private DoctorView toView(Doctor doctor) {

        return new DoctorView(
                doctor.id,
                doctor.name,
                doctor.specialty,
                doctor.department,
                doctor.room,
                doctor.active
        );
    }
}
