// Doctor profile management, including retrieving doctor information, with authentication and authorization checks. 
// And also giving active doctors list to the frontend.

package com.medicareconnect.controller;

import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.StaffRepository;
import com.medicareconnect.repository.UserRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorRepository doctors;
    private final StaffRepository staff;
    private final UserRepository users;

    public DoctorController(
            DoctorRepository doctors,
            StaffRepository staff,
            UserRepository users
    ) {
        this.doctors = doctors;
        this.staff = staff;
        this.users = users;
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

    public record DoctorProfileView(
            Long id,
            String staffId,
            String fullName,
            String email,
            String phone,
            String specialty,
            String department,
            String room,
            String schedule,
            String availableDays,
            BigDecimal consultationFee
    ) {}

    public record DoctorProfileUpdate(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(max = 40) String phone,
            @NotBlank @Size(max = 100) String specialty,
            @NotBlank @Size(max = 100) String department,
            @NotBlank @Size(max = 100) String room,
            @NotBlank @Size(max = 255) String schedule,
            @NotBlank @Size(max = 255) String availableDays,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2)
            BigDecimal consultationFee
    ) {}

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public DoctorProfileView getMyProfile(
            @AuthenticationPrincipal Jwt jwt
    ) {
        return toProfileView(doctorFor(jwt));
    }

    @PutMapping("/me")
    @Transactional
    public DoctorProfileView updateMyProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DoctorProfileUpdate update
    ) {
        Doctor doctor = doctorFor(jwt);
        User user = doctor.user;
        users.findByEmailIgnoreCase(update.email().trim())
                .filter(existing -> !existing.id.equals(user.id))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "That email address is already in use."
                    );
                });

        user.fullName = update.fullName().trim();
        user.email = update.email().trim();
        user.phone = update.phone().trim();
        doctor.name = user.fullName;
        doctor.specialty = update.specialty().trim();
        doctor.department = update.department().trim();
        doctor.room = update.room().trim();
        doctor.schedule = update.schedule().trim();
        doctor.availableDays = update.availableDays().trim();
        doctor.consultationFee = update.consultationFee();

        Staff staffProfile = staff.findByUserId(user.id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff profile not found."
                ));
        staffProfile.department = doctor.department;
        staffProfile.designation = doctor.specialty;
        return toProfileView(doctor);
    }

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

    private DoctorProfileView toProfileView(Doctor doctor) {
        return new DoctorProfileView(
                doctor.id,
                doctor.user.staffId,
                doctor.user.fullName,
                doctor.user.email,
                doctor.user.phone,
                doctor.specialty,
                doctor.department,
                doctor.room,
                doctor.schedule,
                doctor.availableDays,
                doctor.consultationFee
        );
    }

    private Doctor doctorFor(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please sign in again."
            );
        }
        final Long userId;
        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid account session."
            );
        }
        staff.findByUserId(userId)
                .filter(profile -> profile.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "An active doctor account is required."
                ));
        return doctors.findByUserId(userId)
                .filter(doctor -> doctor.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor profile not found."
                ));
    }
}
