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

    // Request for creating staff accounts
    public record NewStaff(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String staffId,
            @NotBlank @Size(min = 8) String password,
            @NotNull User.Role role,
            String department,
            String designation
    ) {}

    public record NewPatient(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String phone,
            @NotBlank @Size(min = 8) String temporaryPassword
    ) {}

    // Reception creates the patient account and profile; the password is hashed before storage.
    @PostMapping("/api/reception/patients")
    @Transactional
    public ResponseEntity<?> registerPatient(@Valid @RequestBody NewPatient request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.phone = request.phone().trim();
        user.passwordHash = encoder.encode(request.temporaryPassword());
        user.role = User.Role.PATIENT;
        users.save(user);

        Patient patient = new Patient();
        patient.user = user;
        patients.save(patient);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "patientId", patient.id,
                "userId", user.id,
                "message", "Patient registered successfully"
        ));
    }

    // Admin creates a new staff account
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

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        String staffId = request.staffId().trim();

        if (users.existsByEmailIgnoreCase(email) ||
                users.findByStaffIdIgnoreCase(staffId).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email or Staff ID already exists"
            );
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.staffId = staffId;
        user.passwordHash = encoder.encode(request.password());
        user.role = request.role();

        users.save(user);

        Staff profile = new Staff();
        profile.user = user;
        profile.department = request.department();
        profile.designation = request.designation();
        profile.active = true;

        staff.save(profile);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", user.id,
                        "staffId", staffId,
                        "role", user.role.name(),
                        "message", "Staff account created successfully"
                ));
    }

    // Admin views active staff accounts
    @GetMapping("/api/admin/staff")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listStaff() {

        return staff.findByActiveTrue()
                .stream()
                .map(profile -> {

                    Map<String, Object> result =
                            new LinkedHashMap<>();

                    result.put("id", profile.id);
                    result.put("userId", profile.user.id);
                    result.put("fullName", profile.user.fullName);
                    result.put("email", profile.user.email);
                    result.put("staffId", profile.user.staffId);
                    result.put("role", profile.user.role.name());
                    result.put("department", profile.department);
                    result.put("designation", profile.designation);
                    result.put("active", profile.active);

                    return result;
                })
                .toList();
    }

    // Admin deactivates a staff account
    @PatchMapping("/api/admin/staff/{id}/deactivate")
    @Transactional
    public Map<String, Object> deactivateStaff(
            @PathVariable Long id) {

        Staff profile = staff.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Staff member not found"
                        )
                );

        profile.active = false;
        staff.save(profile);

        return Map.of(
                "id", profile.id,
                "active", false,
                "message", "Staff account deactivated"
        );
    }

    // Doctor profile request
    public record NewDoctor(
            @NotBlank String name,
            String specialty,
            String department,
            String room
    ) {}

    // Admin creates doctor profile
    @PostMapping("/api/admin/doctors")
    @Transactional
    public ResponseEntity<?> createDoctor(
            @Valid @RequestBody NewDoctor request) {

        Doctor doctor = new Doctor();
        doctor.name = request.name().trim();
        doctor.specialty = request.specialty();
        doctor.department = request.department();
        doctor.room = request.room();
        doctor.active = true;

        doctors.save(doctor);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", doctor.id,
                        "message", "Doctor profile created successfully"
                ));
    }

    // Receptionist views all appointments
    @GetMapping("/api/reception/appointments")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> allAppointments() {

        return appointments.findAll()
                .stream()
                .map(appointment -> {

                    Map<String, Object> result =
                            new LinkedHashMap<>();

                    result.put("id", appointment.id);
                    result.put("patientId", appointment.patient.id);
                    result.put(
                            "patientName",
                            appointment.patient.user.fullName
                    );
                    result.put(
                            "doctorName",
                            appointment.doctor.name
                    );
                    result.put(
                            "appointmentTime",
                            appointment.appointmentTime
                    );
                    result.put(
                            "status",
                            appointment.status.name()
                    );

                    return result;
                })
                .toList();
    }

    // Appointment status update request
    public record StatusUpdate(
            @NotNull Appointment.Status status
    ) {}

    // Receptionist updates appointment status
    @PatchMapping("/api/reception/appointments/{id}/status")
    @Transactional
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
                "status", appointment.status.name(),
                "message", "Appointment status updated"
        );
    }

    // Receptionist views registered patients
    @GetMapping("/api/reception/patients")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listPatients() {

        return patients.findAll()
                .stream()
                .map(patient -> {

                    Map<String, Object> result =
                            new LinkedHashMap<>();

                    result.put("id", patient.id);
                    result.put("name", patient.user.fullName);
                    result.put("email", patient.user.email);

                    return result;
                })
                .toList();
    }
}
