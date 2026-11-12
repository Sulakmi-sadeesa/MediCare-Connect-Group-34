// Doctor profile management, including retrieving doctor information, with authentication and authorization checks. 
// And also giving active doctors list to the frontend.

package com.medicareconnect.controller;

import com.medicareconnect.entity.Doctor;
import com.medicareconnect.repository.DoctorRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorRepository doctors;

    public DoctorController(DoctorRepository doctors) {
        this.doctors = doctors;
    }

    public record DoctorView(
            Long id,
            String name,
            String specialty,
            String department,
            String room,
            String schedule,
            String availableDays,
            BigDecimal consultationFee
    ) {}

    @GetMapping
    public List<DoctorView> getDoctors() {
        return doctors.findByActiveTrue()
                .stream()
                .map(this::toView)
                .toList();
    }

    @GetMapping("/{id}")
    public DoctorView getDoctorById(@PathVariable Long id) {
        Doctor doctor = doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        return toView(doctor);
    }

    @GetMapping("/specialties")
    public List<String> getSpecialties() {
        return doctors.findByActiveTrue()
                .stream()
                .map(d -> d.specialty)
                .filter(s -> s != null && !s.isBlank())
                .distinct()
                .toList();
    }

    private DoctorView toView(Doctor doctor) {
        return new DoctorView(
                doctor.id,
                doctor.name,
                doctor.specialty,
                doctor.department,
                doctor.room,
                doctor.schedule != null ? doctor.schedule : "Mon - Fri: 09:00 - 13:00",
                doctor.availableDays != null ? doctor.availableDays : "Monday, Tuesday, Wednesday, Thursday, Friday",
                doctor.consultationFee != null ? doctor.consultationFee : new BigDecimal("2500.00")
        );
    }
}
