package com.medicareconnect.config;

import com.medicareconnect.entity.User;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.repository.UserRepository;
import com.medicareconnect.repository.StaffRepository;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class AdminInitializer implements ApplicationRunner {

    private final UserRepository users;
    private final StaffRepository staff;
    private final PasswordEncoder encoder;

    public AdminInitializer(
            UserRepository users,
            StaffRepository staff,
            PasswordEncoder encoder) {

        this.users = users;
        this.staff = staff;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        String email = System.getenv("ADMIN_EMAIL");
        String password = System.getenv("ADMIN_PASSWORD");

        if (email == null || email.isBlank() ||
                password == null || password.length() < 12) {

            System.out.println(
                    "Admin setup skipped: configure ADMIN_EMAIL " +
                    "and ADMIN_PASSWORD (minimum 12 characters)."
            );
            return;
        }

        email = email.trim().toLowerCase(java.util.Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            System.out.println(
                    "Admin setup skipped: account already exists."
            );
            return;
        }

        String staffId = "ADMIN001";

        if (users.findByStaffIdIgnoreCase(staffId).isPresent()) {
            System.out.println(
                    "Admin setup skipped: Staff ID already exists."
            );
            return;
        }

        User admin = new User();

        admin.fullName = "System Administrator";
        admin.email = email;
        admin.staffId = staffId;
        admin.passwordHash = encoder.encode(password);
        admin.role = User.Role.ADMIN;

        users.save(admin);

        Staff profile = new Staff();
        profile.user = admin;
        profile.department = "Administration";
        profile.designation = "System Administrator";
        profile.active = true;

        staff.save(profile);

        System.out.println(
                "Development admin account created successfully."
        );
    }
}
