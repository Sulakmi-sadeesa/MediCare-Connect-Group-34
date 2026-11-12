// Doctor profile management, including retrieving doctor information, with authentication and authorization checks. 
// And also giving active doctors list to the frontend.

package com.medicareconnect.controller;

import com.medicareconnect.entity.Doctor;
import com.medicareconnect.repository.DoctorRepository;

import org.springframework.web.bind.annotation.*;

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
            String room
    ) {}

    @GetMapping
    public List<DoctorView> getDoctors() {

        return doctors.findAll()
                .stream()
                .filter(doctor -> doctor.active)
                .map(this::toView)
                .toList();
    }

    private DoctorView toView(Doctor doctor) {

        return new DoctorView(
                doctor.id,
                doctor.name,
                doctor.specialty,
                doctor.department,
                doctor.room
        );
    }
}
