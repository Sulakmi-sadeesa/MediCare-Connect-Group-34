// The StaffController class provides RESTful API endpoints to manage staff members, doctors, appointments, patients, and payments.
// It handles receptionist patient registration, patient searches, appointment booking/status, payment recording, and admin user/doctor management.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AuditLogService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
public class StaffController {

    private final UserRepository users;
    private final StaffRepository staff;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final PatientQrRepository qrCodes;
    private final PaymentRepository payments;
    private final PasswordEncoder encoder;
    private final AuditLogService auditLogService;

    public StaffController(
            UserRepository users,
            StaffRepository staff,
            PatientRepository patients,
            DoctorRepository doctors,
            AppointmentRepository appointments,
            PatientQrRepository qrCodes,
            PaymentRepository payments,
            PasswordEncoder encoder,
            AuditLogService auditLogService) {

        this.users = users;
        this.staff = staff;
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.qrCodes = qrCodes;
        this.payments = payments;
        this.encoder = encoder;
        this.auditLogService = auditLogService;
    }

    // ==========================================
    // 1. RECEPTIONIST PATIENT MANAGEMENT (FR10, FR11)
    // ==========================================

    public record ReceptionRegisterPatient(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String phone,
            String dateOfBirth,
            String gender,
            String address,
            String bloodGroup,
            String allergies,
            String password
    ) {}

    public record UpdatePatientRequest(
            String fullName,
            String phone,
            String dateOfBirth,
            String gender,
            String address,
            String bloodGroup,
            String allergies
    ) {}

    // FR10: Receptionist registers a new patient
    @PostMapping("/api/reception/patients")
    @Transactional
    public ResponseEntity<?> receptionRegisterPatient(
            @Valid @RequestBody ReceptionRegisterPatient request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user with this email address is already registered."
            );
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.phone = request.phone().trim();
        String pwd = (request.password() != null && !request.password().isBlank())
                ? request.password()
                : "Welcome@" + (1000 + new Random().nextInt(9000));
        user.passwordHash = encoder.encode(pwd);
        user.role = User.Role.PATIENT;
        users.save(user);

        Patient patient = new Patient();
        patient.user = user;
        patient.patientId = "PID-" + String.format("%04d", user.id);
        patient.gender = request.gender();
        patient.address = request.address();
        patient.bloodGroup = request.bloodGroup();
        patient.allergies = request.allergies();

        if (request.dateOfBirth() != null && !request.dateOfBirth().isBlank()) {
            try {
                patient.dateOfBirth = LocalDate.parse(request.dateOfBirth().trim());
            } catch (Exception ignored) {}
        }

        patients.save(patient);

        // Generate QR code for patient
        PatientQr qr = new PatientQr();
        qr.patient = patient;
        qr.qrToken = UUID.randomUUID().toString();
        qrCodes.save(qr);

        auditLogService.logWithStatus(
                "RECEPTION_REGISTER",
                "PATIENT",
                patient.id,
                "Reception registered patient " + patient.patientId + " (" + user.fullName + ")",
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", patient.id,
                "patientId", patient.patientId,
                "fullName", user.fullName,
                "email", user.email,
                "phone", user.phone,
                "qrToken", qr.qrToken,
                "temporaryPassword", pwd,
                "message", "Patient successfully registered by Reception"
        ));
    }

    // FR11: Search patient records by Patient ID, Name, Phone, or Email
    @GetMapping("/api/reception/patients/search")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> searchPatients(
            @RequestParam(required = false, defaultValue = "") String query) {

        List<Patient> list = query.isBlank()
                ? patients.findAllByOrderByIdDesc()
                : patients.searchPatients(query.trim());

        return list.stream().map(this::toPatientSummary).toList();
    }

    // Receptionist views all registered patients
    @GetMapping("/api/reception/patients")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listPatients() {
        return patients.findAllByOrderByIdDesc()
                .stream()
                .map(this::toPatientSummary)
                .toList();
    }

    // Get single patient full profile
    @GetMapping("/api/reception/patients/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getPatientDetails(@PathVariable Long id) {
        Patient patient = patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        Optional<PatientQr> qr = qrCodes.findByPatientId(patient.id);

        Map<String, Object> result = toPatientSummary(patient);
        result.put("dateOfBirth", patient.dateOfBirth);
        result.put("gender", patient.gender);
        result.put("address", patient.address);
        result.put("bloodGroup", patient.bloodGroup);
        result.put("allergies", patient.allergies);
        result.put("qrToken", qr.map(q -> q.qrToken).orElse(null));

        return result;
    }

    // Update patient profile by reception or admin
    @PutMapping("/api/reception/patients/{id}")
    @Transactional
    public Map<String, Object> updatePatient(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePatientRequest request) {

        Patient patient = patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            patient.user.fullName = request.fullName().trim();
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            patient.user.phone = request.phone().trim();
        }
        if (request.gender() != null) {
            patient.gender = request.gender();
        }
        if (request.address() != null) {
            patient.address = request.address();
        }
        if (request.bloodGroup() != null) {
            patient.bloodGroup = request.bloodGroup();
        }
        if (request.allergies() != null) {
            patient.allergies = request.allergies();
        }
        if (request.dateOfBirth() != null && !request.dateOfBirth().isBlank()) {
            try {
                patient.dateOfBirth = LocalDate.parse(request.dateOfBirth().trim());
            } catch (Exception ignored) {}
        }

        patients.save(patient);

        auditLogService.logWithStatus(
                "UPDATE",
                "PATIENT",
                patient.id,
                "Updated details for patient " + patient.patientId,
                "SUCCESS"
        );

        return getPatientDetails(patient.id);
    }

    // ==========================================
    // 2. APPOINTMENT MANAGEMENT (FR12)
    // ==========================================

    // Receptionist views all appointments
    @GetMapping("/api/reception/appointments")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> allAppointments() {
        return appointments.findAllByOrderByAppointmentTimeDesc()
                .stream()
                .map(appt -> {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("id", appt.id);
                    result.put("patientId", appt.patient.id);
                    result.put("patientCode", appt.patient.patientId);
                    result.put("patientName", appt.patient.user.fullName);
                    result.put("patientPhone", appt.patient.user.phone);
                    result.put("doctorId", appt.doctor.id);
                    result.put("doctorName", appt.doctor.name);
                    result.put("doctorSpecialty", appt.doctor.specialty);
                    result.put("doctorRoom", appt.doctor.room);
                    result.put("appointmentTime", appt.appointmentTime);
                    result.put("service", appt.service);
                    result.put("channelNumber", appt.channelNumber != null ? appt.channelNumber : 1);
                    result.put("status", appt.status.name());
                    result.put("notes", appt.notes);
                    return result;
                })
                .toList();
    }

    public record ReceptionBookingRequest(
            @NotNull Long patientId,
            @NotNull Long doctorId,
            @NotNull LocalDateTime appointmentTime,
            @NotBlank String service,
            String notes
    ) {}

    // Receptionist books an appointment for a patient
    @PostMapping("/api/reception/appointments")
    @Transactional
    public ResponseEntity<?> receptionBookAppointment(
            @Valid @RequestBody ReceptionBookingRequest request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        Doctor doctor = doctors.findById(request.doctorId())
                .filter(d -> d.active)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found or inactive"));

        LocalDate apptDate = request.appointmentTime().toLocalDate();
        long count = appointments.countByDoctorIdAndAppointmentTimeBetween(
                doctor.id,
                apptDate.atStartOfDay(),
                apptDate.plusDays(1).atStartOfDay()
        );
        int channelNumber = (int) (count + 1);

        Appointment appt = new Appointment();
        appt.patient = patient;
        appt.doctor = doctor;
        appt.appointmentTime = request.appointmentTime();
        appt.service = request.service();
        appt.channelNumber = channelNumber;
        appt.notes = request.notes();
        appt.status = Appointment.Status.BOOKED;
        appointments.save(appt);

        // Auto create pending payment
        Payment payment = new Payment();
        payment.patient = patient;
        payment.appointment = appt;
        payment.amount = doctor.consultationFee != null ? doctor.consultationFee : new BigDecimal("2500.00");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payment.createdAt = LocalDateTime.now();
        payments.save(payment);

        auditLogService.logWithStatus(
                "RECEPTION_BOOK",
                "APPOINTMENT",
                appt.id,
                "Reception booked appointment #" + appt.id + " for patient " + patient.patientId + " (Channel #" + channelNumber + ")",
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", appt.id,
                "channelNumber", channelNumber,
                "status", appt.status.name(),
                "message", "Appointment booked successfully"
        ));
    }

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

        auditLogService.logWithStatus(
                "STATUS_UPDATE",
                "APPOINTMENT",
                appointment.id,
                "Updated status to " + appointment.status,
                "SUCCESS"
        );

        return Map.of(
                "id", appointment.id,
                "status", appointment.status.name(),
                "message", "Appointment status updated"
        );
    }

    // ==========================================
    // 3. PAYMENT MANAGEMENT (FR13)
    // ==========================================

    public record ReceptionPaymentCreate(
            @NotNull Long patientId,
            Long appointmentId,
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            String notes
    ) {}

    public record ReceptionPaymentStatusUpdate(
            @NotNull Payment.Status status,
            String transactionReference
    ) {}

    // Receptionist views all payments
    @GetMapping("/api/reception/payments")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> allPayments() {
        return payments.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toPaymentView)
                .toList();
    }

    // Receptionist creates a new payment charge
    @PostMapping("/api/reception/payments")
    @Transactional
    public ResponseEntity<?> createPayment(
            @Valid @RequestBody ReceptionPaymentCreate request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        Appointment appointment = null;
        if (request.appointmentId() != null) {
            appointment = appointments.findById(request.appointmentId()).orElse(null);
        }

        Payment payment = new Payment();
        payment.patient = patient;
        payment.appointment = appointment;
        payment.amount = request.amount();
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payment.createdAt = LocalDateTime.now();
        payments.save(payment);

        auditLogService.logWithStatus(
                "CREATE",
                "PAYMENT",
                payment.id,
                "Created bill of LKR " + payment.amount + " for patient " + patient.patientId,
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(toPaymentView(payment));
    }

    // Receptionist updates payment status (e.g. mark PAID when receiving cash/card)
    @PatchMapping("/api/reception/payments/{id}/status")
    @Transactional
    public Map<String, Object> updatePaymentStatus(
            @PathVariable Long id,
            @Valid @RequestBody ReceptionPaymentStatusUpdate request) {

        Payment payment = payments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment record not found"));

        payment.status = request.status();
        if (request.transactionReference() != null && !request.transactionReference().isBlank()) {
            payment.transactionReference = request.transactionReference().trim();
        } else if (payment.transactionReference == null || payment.transactionReference.isBlank()) {
            payment.transactionReference = "TXN-" + System.currentTimeMillis();
        }

        if (payment.status == Payment.Status.PAID) {
            payment.paidAt = LocalDateTime.now();
        }

        payments.save(payment);

        auditLogService.logWithStatus(
                "PAYMENT_UPDATE",
                "PAYMENT",
                payment.id,
                "Payment #" + payment.id + " updated to " + payment.status,
                "SUCCESS"
        );

        return toPaymentView(payment);
    }

    // ==========================================
    // 4. DOCTOR MANAGEMENT (ADMIN)
    // ==========================================

    public record NewDoctor(
            @NotBlank String name,
            String specialty,
            String department,
            String room,
            String schedule,
            String availableDays,
            BigDecimal consultationFee
    ) {}

    public record UpdateDoctor(
            String name,
            String specialty,
            String department,
            String room,
            String schedule,
            String availableDays,
            BigDecimal consultationFee,
            Boolean active
    ) {}

    // Admin views all doctors
    @GetMapping("/api/admin/doctors")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> adminListDoctors() {
        return doctors.findAll()
                .stream()
                .map(this::toDoctorAdminView)
                .toList();
    }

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
        doctor.schedule = request.schedule() != null ? request.schedule() : "Mon - Fri: 09:00 - 13:00";
        doctor.availableDays = request.availableDays() != null ? request.availableDays() : "Mon, Tue, Wed, Thu, Fri";
        doctor.consultationFee = request.consultationFee() != null ? request.consultationFee() : new BigDecimal("2500.00");
        doctor.active = true;

        doctors.save(doctor);

        auditLogService.logWithStatus(
                "CREATE",
                "DOCTOR",
                doctor.id,
                "Created doctor profile for " + doctor.name,
                "SUCCESS"
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(toDoctorAdminView(doctor));
    }

    // Admin updates doctor profile
    @PutMapping("/api/admin/doctors/{id}")
    @Transactional
    public Map<String, Object> updateDoctor(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDoctor request) {

        Doctor doctor = doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        if (request.name() != null) doctor.name = request.name().trim();
        if (request.specialty() != null) doctor.specialty = request.specialty();
        if (request.department() != null) doctor.department = request.department();
        if (request.room() != null) doctor.room = request.room();
        if (request.schedule() != null) doctor.schedule = request.schedule();
        if (request.availableDays() != null) doctor.availableDays = request.availableDays();
        if (request.consultationFee() != null) doctor.consultationFee = request.consultationFee();
        if (request.active() != null) doctor.active = request.active();

        doctors.save(doctor);

        auditLogService.logWithStatus(
                "UPDATE",
                "DOCTOR",
                doctor.id,
                "Updated doctor profile for " + doctor.name,
                "SUCCESS"
        );

        return toDoctorAdminView(doctor);
    }

    // Admin toggles doctor active status
    @PatchMapping("/api/admin/doctors/{id}/status")
    @Transactional
    public Map<String, Object> toggleDoctorStatus(@PathVariable Long id) {
        Doctor doctor = doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        doctor.active = !doctor.active;
        doctors.save(doctor);

        return Map.of(
                "id", doctor.id,
                "active", doctor.active,
                "message", "Doctor status updated"
        );
    }

    // ==========================================
    // 5. STAFF & USER MANAGEMENT (ADMIN) (FR24, FR25)
    // ==========================================

    public record NewStaff(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String staffId,
            @NotBlank @Size(min = 6) String password,
            @NotNull User.Role role,
            String department,
            String designation,
            String phone
    ) {}

    public record UpdateStaff(
            String fullName,
            String phone,
            String department,
            String designation,
            User.Role role
    ) {}

    // Admin creates a new staff account
    @PostMapping("/api/admin/staff")
    @Transactional
    public ResponseEntity<?> createStaff(
            @Valid @RequestBody NewStaff request) {

        if (request.role() == User.Role.PATIENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Staff role required (cannot be PATIENT)"
            );
        }

        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String staffId = request.staffId().trim().toUpperCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email) || users.findByStaffIdIgnoreCase(staffId).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email or Staff ID already exists"
            );
        }

        User user = new User();
        user.fullName = request.fullName().trim();
        user.email = email;
        user.staffId = staffId;
        user.phone = request.phone();
        user.passwordHash = encoder.encode(request.password());
        user.role = request.role();

        users.save(user);

        Staff profile = new Staff();
        profile.user = user;
        profile.department = request.department();
        profile.designation = request.designation();
        profile.active = true;

        staff.save(profile);

        // If the staff member is a DOCTOR, link or create a Doctor record
        if (user.role == User.Role.DOCTOR) {
            if (doctors.findByUserId(user.id).isEmpty()) {
                Doctor doctor = new Doctor();
                doctor.user = user;
                doctor.name = user.fullName.startsWith("Dr.") ? user.fullName : "Dr. " + user.fullName;
                doctor.specialty = request.designation() != null ? request.designation() : "Consultant";
                doctor.department = request.department() != null ? request.department() : "OPD";
                doctor.room = "Consultation Room";
                doctor.active = true;
                doctors.save(doctor);
            }
        }

        auditLogService.logWithStatus(
                "CREATE",
                "STAFF",
                profile.id,
                "Created staff account " + staffId + " (" + user.role + ")",
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", profile.id,
                "userId", user.id,
                "staffId", staffId,
                "role", user.role.name(),
                "message", "Staff account created successfully"
        ));
    }

    // Admin views all staff accounts
    @GetMapping("/api/admin/staff")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listStaff() {
        return staff.findAll()
                .stream()
                .map(this::toStaffView)
                .toList();
    }

    // Admin views single staff profile
    @GetMapping("/api/admin/staff/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getStaffById(@PathVariable Long id) {
        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff member not found"));
        return toStaffView(profile);
    }

    // Admin updates staff profile
    @PutMapping("/api/admin/staff/{id}")
    @Transactional
    public Map<String, Object> updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaff request) {

        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff member not found"));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            profile.user.fullName = request.fullName().trim();
        }
        if (request.phone() != null) {
            profile.user.phone = request.phone().trim();
        }
        if (request.department() != null) {
            profile.department = request.department();
        }
        if (request.designation() != null) {
            profile.designation = request.designation();
        }
        if (request.role() != null && request.role() != User.Role.PATIENT) {
            profile.user.role = request.role();
        }

        staff.save(profile);
        users.save(profile.user);

        return toStaffView(profile);
    }

    // Admin deactivates/reactivates a staff account
    @PatchMapping("/api/admin/staff/{id}/deactivate")
    @Transactional
    public Map<String, Object> deactivateStaff(@PathVariable Long id) {
        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff member not found"));

        profile.active = !profile.active;
        staff.save(profile);

        auditLogService.logWithStatus(
                "STATUS_CHANGE",
                "STAFF",
                profile.id,
                "Staff member " + profile.user.staffId + " active status set to " + profile.active,
                "SUCCESS"
        );

        return Map.of(
                "id", profile.id,
                "active", profile.active,
                "message", profile.active ? "Staff account activated" : "Staff account deactivated"
        );
    }

    // FR24: Admin views all users
    @GetMapping("/api/admin/users")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAllUsers() {
        return users.findAll()
                .stream()
                .map(u -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("id", u.id);
                    map.put("fullName", u.fullName);
                    map.put("email", u.email);
                    map.put("phone", u.phone);
                    map.put("staffId", u.staffId);
                    map.put("role", u.role.name());
                    return map;
                })
                .toList();
    }

    // Helper converters
    private Map<String, Object> toPatientSummary(Patient patient) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", patient.id);
        result.put("patientId", patient.patientId != null ? patient.patientId : "PID-" + String.format("%04d", patient.id));
        result.put("name", patient.user.fullName);
        result.put("fullName", patient.user.fullName);
        result.put("email", patient.user.email);
        result.put("phone", patient.user.phone);
        result.put("gender", patient.gender);
        result.put("address", patient.address);
        result.put("bloodGroup", patient.bloodGroup);
        result.put("dateOfBirth", patient.dateOfBirth);
        return result;
    }

    private Map<String, Object> toPaymentView(Payment p) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", p.id);
        result.put("patientId", p.patient.id);
        result.put("patientCode", p.patient.patientId);
        result.put("patientName", p.patient.user.fullName);
        result.put("appointmentId", p.appointment != null ? p.appointment.id : null);
        result.put("amount", p.amount);
        result.put("currency", p.currency);
        result.put("status", p.status.name());
        result.put("transactionReference", p.transactionReference);
        result.put("createdAt", p.createdAt);
        result.put("paidAt", p.paidAt);
        return result;
    }

    private Map<String, Object> toDoctorAdminView(Doctor d) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", d.id);
        result.put("name", d.name);
        result.put("specialty", d.specialty);
        result.put("department", d.department);
        result.put("room", d.room);
        result.put("schedule", d.schedule);
        result.put("availableDays", d.availableDays);
        result.put("consultationFee", d.consultationFee);
        result.put("active", d.active);
        return result;
    }

    private Map<String, Object> toStaffView(Staff profile) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", profile.id);
        result.put("userId", profile.user.id);
        result.put("fullName", profile.user.fullName);
        result.put("email", profile.user.email);
        result.put("staffId", profile.user.staffId);
        result.put("role", profile.user.role.name());
        result.put("department", profile.department);
        result.put("designation", profile.designation);
        result.put("phone", profile.user.phone);
        result.put("active", profile.active);
        return result;
    }
}
