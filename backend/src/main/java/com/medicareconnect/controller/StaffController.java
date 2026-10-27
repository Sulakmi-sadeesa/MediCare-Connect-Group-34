// The StaffController class provides RESTful API endpoints to manage staff members, doctors, appointments, and patients.
// It handles staff account creation, doctor profile management, appointment status updates, and patient list retrieval.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
public class StaffController {

    private final UserRepository users;
    private final StaffRepository staff;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final PasswordEncoder encoder;

    public StaffController(
            UserRepository users,
            StaffRepository staff,
            PatientRepository patients,
            DoctorRepository doctors,
            AppointmentRepository appointments,
            PasswordEncoder encoder) {

        this.users = users;
        this.staff = staff;
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.encoder = encoder;
    }

    public record NewStaff(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String staffId,
            @NotBlank @Size(min = 8) String password,
            @NotNull User.Role role,
            String department,
            String designation
    ) {}

    @PostMapping("/api/admin/staff")
    @Transactional
    public ResponseEntity<?> createStaff(
            @Valid @RequestBody NewStaff request) {

        if (request.role() == User.Role.PATIENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Staff role required"
            );
        }

        String email = request.email().trim().toLowerCase();

        if (users.existsByEmailIgnoreCase(email) ||
                users.findByStaffIdIgnoreCase(
                        request.staffId()
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Account already exists"
            );
        }

        User user = new User();
        user.fullName = request.fullName();
        user.email = email;
        user.staffId = request.staffId();
        user.passwordHash = encoder.encode(request.password());
        user.role = request.role();

        users.save(user);

        Staff profile = new Staff();
        profile.user = user;
        profile.department = request.department();
        profile.designation = request.designation();
        profile.active = true;

        staff.save(profile);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", user.id));
    }

    public record NewDoctor(
            @NotBlank String name,
            String specialty,
            String department,
            String room
    ) {}

    @PostMapping("/api/admin/doctors")
    public ResponseEntity<?> createDoctor(
            @Valid @RequestBody NewDoctor request) {

        Doctor doctor = new Doctor();
        doctor.name = request.name();
        doctor.specialty = request.specialty();
        doctor.department = request.department();
        doctor.room = request.room();
        doctor.active = true;

        doctors.save(doctor);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", doctor.id));
    }

    @GetMapping("/api/reception/appointments")
    public List<Map<String, Object>> allAppointments() {

        return appointments.findAll().stream().map(a -> {
            Map<String, Object> result = new LinkedHashMap<>();

            result.put("id", a.id);
            result.put("patientId", a.patient.id);
            result.put("patientName", a.patient.user.fullName);
            result.put("doctorName", a.doctor.name);
            result.put("appointmentTime", a.appointmentTime);
            result.put("status", a.status.name());

            return result;
        }).toList();
    }

    public record StatusUpdate(
            @NotNull Appointment.Status status
    ) {}

    @PatchMapping("/api/reception/appointments/{id}/status")
    public Map<String, Object> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdate request) {

        Appointment appointment = appointments.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        )
                );

        appointment.status = request.status();
        appointments.save(appointment);

        return Map.of(
                "id", appointment.id,
                "status", appointment.status.name()
        );
    }

    @GetMapping("/api/reception/patients")
    public List<Map<String, Object>> listPatients() {

        return patients.findAll().stream()
                .map(patient -> {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("id", patient.id);
                    result.put("name", patient.user.fullName);
                    result.put("email", patient.user.email);
                    return result;
                })
                .toList();
    }
}
