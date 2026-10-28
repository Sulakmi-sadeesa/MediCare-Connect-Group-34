// Used to create staff accounts and retrieve the list of active staff members.
// Important: Setting active=false alone does not block login.
// Logic to reject login attempts from inactive staff must also be added to AuthService later.

package com.medicareconnect.service;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class StaffService {

    private final StaffRepository staff;
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public StaffService(
            StaffRepository staff,
            UserRepository users,
            PasswordEncoder encoder) {

        this.staff = staff;
        this.users = users;
        this.encoder = encoder;
    }

    public record NewStaff(
            String fullName,
            String email,
            String staffId,
            String password,
            User.Role role,
            String department,
            String designation
    ) {}

    public record StaffView(
            Long id,
            Long userId,
            String fullName,
            String staffId,
            String role,
            String department,
            String designation,
            boolean active
    ) {}

    // Create a new staff account
    @Transactional
    public StaffView createStaff(NewStaff request) {

        if (request.role() == null ||
                request.role() == User.Role.PATIENT) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid staff role required"
            );
        }

        if (request.fullName() == null ||
                request.fullName().isBlank() ||
                request.email() == null ||
                request.email().isBlank() ||
                request.staffId() == null ||
                request.staffId().isBlank() ||
                request.password() == null ||
                request.password().length() < 8) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid staff details"
            );
        }

        String email = request.email().trim().toLowerCase();
        String staffId = request.staffId().trim();

        if (users.existsByEmailIgnoreCase(email) ||
                users.findByStaffIdIgnoreCase(staffId).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff account already exists"
            );
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.staffId = staffId;
        user.role = request.role();
        user.passwordHash = encoder.encode(request.password());

        users.save(user);

        Staff profile = new Staff();
        profile.user = user;
        profile.department = request.department();
        profile.designation = request.designation();
        profile.active = true;

        return toView(staff.save(profile));
    }

    @Transactional(readOnly = true)
    public List<StaffView> getActiveStaff() {

        return staff.findByActiveTrue()
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public StaffView deactivateStaff(Long id) {

        Staff profile = staff.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Staff not found"
                        )
                );

        profile.active = false;

        return toView(staff.save(profile));
    }

    private StaffView toView(Staff profile) {

        return new StaffView(
                profile.id,
                profile.user.id,
                profile.user.fullName,
                profile.user.staffId,
                profile.user.role.name(),
                profile.department,
                profile.designation,
                profile.active
        );
    }
}
