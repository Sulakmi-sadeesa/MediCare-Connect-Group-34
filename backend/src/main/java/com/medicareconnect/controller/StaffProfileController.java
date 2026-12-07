package com.medicareconnect.controller;

import com.medicareconnect.entity.User;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.repository.UserRepository;
import com.medicareconnect.repository.StaffRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/staff/profile")
public class StaffProfileController {

    private final UserRepository users;
    private final StaffRepository staff;

    public StaffProfileController(
            UserRepository users,
            StaffRepository staff) {

        this.users = users;
        this.staff = staff;
    }

    public record ProfileRequest(
            String fullName,
            String phone,
            String profilePhoto
    ) {}

    // Load authenticated staff profile

    @GetMapping
    @Transactional(readOnly = true)
    public Map<String, Object> getProfile(
            @AuthenticationPrincipal Jwt jwt) {

        User user = getCurrentUser(jwt);

        return toProfile(user);
    }

    // Update staff profile

    @PutMapping
    @Transactional
    public Map<String, Object> updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody ProfileRequest request) {

        User user = getCurrentUser(jwt);

        if (request.fullName() == null ||
                request.fullName().isBlank() ||
                request.fullName().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid full name"
            );
        }

        if (request.phone() == null ||
                !request.phone().matches("[+0-9 ()-]{7,25}")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid phone number"
            );
        }

        user.fullName = request.fullName().trim();
        user.phone = request.phone().trim();

        if (request.profilePhoto() != null) {

            String photo = request.profilePhoto();

            if (photo.isBlank()) {

                user.profilePhoto = null;

            } else {

                validatePhoto(photo);

                user.profilePhoto = photo;
            }
        }

        users.save(user);

        Map<String, Object> result = toProfile(user);

        result.put(
                "message",
                "Profile updated successfully"
        );

        return result;
    }

    // Validate profile photo

    private void validatePhoto(String photo) {

        if (photo.length() > 2800000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Profile photo must be smaller than 2 MB"
            );
        }

        boolean jpeg = photo.startsWith(
                "data:image/jpeg;base64,"
        );

        boolean png = photo.startsWith(
                "data:image/png;base64,"
        );

        if (!jpeg && !png) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only JPEG and PNG images are allowed"
            );
        }

        try {

            String encoded = photo.substring(
                    photo.indexOf(',') + 1
            );

            byte[] bytes = Base64.getDecoder()
                    .decode(encoded);

            boolean validJpeg =
                    bytes.length > 3 &&
                    (bytes[0] & 255) == 255 &&
                    (bytes[1] & 255) == 216 &&
                    (bytes[2] & 255) == 255;

            boolean validPng =
                    bytes.length > 8 &&
                    (bytes[0] & 255) == 137 &&
                    bytes[1] == 80 &&
                    bytes[2] == 78 &&
                    bytes[3] == 71 &&
                    bytes[4] == 13 &&
                    bytes[5] == 10 &&
                    bytes[6] == 26 &&
                    bytes[7] == 10;

            if (bytes.length > 2 * 1024 * 1024 ||
                    !(jpeg && validJpeg ||
                      png && validPng)) {

                throw new IllegalArgumentException();
            }

        } catch (IllegalArgumentException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid profile photo"
            );
        }
    }

    // Find authenticated user

    private User getCurrentUser(Jwt jwt) {

        if (jwt == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login again"
            );
        }

        Long userId;

        try {

            userId = Long.valueOf(jwt.getSubject());

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid login session"
            );
        }

        User user = users.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        if (user.role == User.Role.PATIENT ||
                !Boolean.TRUE.equals(user.enabled)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied"
            );
        }

        Staff profile = staff.findByUserId(user.id)
                .orElse(null);

        if (profile != null &&
                (profile.archived || !profile.active)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Staff account is inactive"
            );
        }

        return user;
    }

    // Return staff profile details

    private Map<String, Object> toProfile(User user) {

        Staff profile = staff.findByUserId(user.id)
                .orElse(null);

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("id", user.id);
        result.put("fullName", user.fullName);
        result.put("email", user.email);
        result.put("phone", user.phone);
        result.put("staffId", user.staffId);
        result.put("role", user.role.name());
        result.put("profilePhoto", user.profilePhoto);

        result.put(
                "department",
                profile != null
                        ? profile.department
                        : null
        );

        result.put(
                "designation",
                profile != null
                        ? profile.designation
                        : null
        );

        result.put(
                "startDate",
                profile != null
                        ? profile.startDate
                        : null
        );

        result.put(
                "status",
                Boolean.TRUE.equals(user.enabled) &&
                        (profile == null ||
                         profile.active && !profile.archived)
                        ? "Active"
                        : "Inactive"
        );

        return result;
    }
}