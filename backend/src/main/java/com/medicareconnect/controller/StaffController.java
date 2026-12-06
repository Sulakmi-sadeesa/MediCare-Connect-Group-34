package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import com.medicareconnect.service.AccountInvitationService;
import com.medicareconnect.service.AuditLogService;
import com.medicareconnect.service.DoctorAvailability;
import com.medicareconnect.service.TemporaryPasswordGenerator;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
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
    private final AccountInvitationService invitationService;
    private final AuditLogService auditLogService;
    private final TemporaryPasswordGenerator temporaryPasswords;

    public StaffController(
            UserRepository users,
            StaffRepository staff,
            PatientRepository patients,
            DoctorRepository doctors,
            AppointmentRepository appointments,
            PatientQrRepository qrCodes,
            PaymentRepository payments,
            PasswordEncoder encoder,
            AccountInvitationService invitationService,
            AuditLogService auditLogService,
            TemporaryPasswordGenerator temporaryPasswords) {

        this.users = users;
        this.staff = staff;
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.qrCodes = qrCodes;
        this.payments = payments;
        this.encoder = encoder;
        this.invitationService = invitationService;
        this.auditLogService = auditLogService;
        this.temporaryPasswords = temporaryPasswords;
    }

    // Receptionist patient management

    public record ReceptionRegisterPatient(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String phone,
            String dateOfBirth,
            String gender,
            String address,
            String bloodGroup,
            String allergies,
            @NotNull @AssertTrue Boolean privacyNoticeAccepted,
            Boolean portalInvitationConsent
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
        user.passwordHash = encoder.encode(UUID.randomUUID().toString());
        user.role = User.Role.PATIENT;
        user.enabled = false;
        users.save(user);

        Patient patient = new Patient();
        patient.user = user;
        patient.patientId = "PID-" + String.format("%04d", user.id);
        patient.privacyNoticeAcceptedAt = java.time.Instant.now();
        patient.gender = request.gender();
        patient.address = request.address();
        patient.bloodGroup = request.bloodGroup();
        patient.allergies = request.allergies();

        boolean invitationRequested =
                Boolean.TRUE.equals(request.portalInvitationConsent());

        if (invitationRequested) {
            patient.portalInvitationConsentAt = java.time.Instant.now();
        }

        if (request.dateOfBirth() != null &&
                !request.dateOfBirth().isBlank()) {

            try {
                patient.dateOfBirth =
                        LocalDate.parse(request.dateOfBirth().trim());

            } catch (java.time.format.DateTimeParseException exception) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Date of birth must use YYYY-MM-DD format"
                );
            }
        }

        patients.save(patient);

        PatientQr qr = new PatientQr();
        qr.patient = patient;
        qr.qrToken = UUID.randomUUID().toString();
        qrCodes.save(qr);

        if (invitationRequested) {
            invitationService.sendInvitation(user);
        }

        auditLogService.logWithStatus(
                "RECEPTION_REGISTER",
                "PATIENT",
                patient.id,
                "Reception registered patient " +
                        patient.patientId + " (" + user.fullName + ")",
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", patient.id,
                "patientId", patient.patientId,
                "fullName", user.fullName,
                "email", user.email,
                "phone", user.phone,
                "invitationSent", invitationRequested,
                "message", invitationRequested
                        ? "Patient registered; account invitation sent"
                        : "Patient registered; portal invitation not requested"
        ));
    }

    @GetMapping("/api/reception/patients/search")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> searchPatients(
            @RequestParam(required = false, defaultValue = "")
            String query) {

        List<Patient> list = query.isBlank()
                ? patients.findAllByOrderByIdDesc()
                : patients.searchPatients(query.trim());

        return list.stream()
                .map(this::toPatientSummary)
                .toList();
    }

    @GetMapping("/api/reception/patients")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listPatients() {

        return patients.findAllByOrderByIdDesc()
                .stream()
                .map(this::toPatientSummary)
                .toList();
    }

    @GetMapping("/api/reception/patients/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getPatientDetails(
            @PathVariable Long id) {

        Patient patient = patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        Optional<PatientQr> qr =
                qrCodes.findByPatientId(patient.id);

        Map<String, Object> result = toPatientSummary(patient);

        result.put("dateOfBirth", patient.dateOfBirth);
        result.put("gender", patient.gender);
        result.put("address", patient.address);
        result.put("bloodGroup", patient.bloodGroup);
        result.put("allergies", patient.allergies);
        result.put("qrToken", qr.map(q -> q.qrToken).orElse(null));

        return result;
    }

    @PutMapping("/api/reception/patients/{id}")
    @Transactional
    public Map<String, Object> updatePatient(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePatientRequest request) {

        Patient patient = patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        if (request.fullName() != null &&
                !request.fullName().isBlank()) {
            patient.user.fullName = request.fullName().trim();
        }

        if (request.phone() != null &&
                !request.phone().isBlank()) {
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

        if (request.dateOfBirth() != null &&
                !request.dateOfBirth().isBlank()) {

            try {
                patient.dateOfBirth =
                        LocalDate.parse(request.dateOfBirth().trim());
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

    // Appointment management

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
                    result.put(
                            "channelNumber",
                            appt.channelNumber != null
                                    ? appt.channelNumber : 1
                    );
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
            String notes,
            @NotNull @AssertTrue Boolean patientConsent
    ) {}

    @PostMapping("/api/reception/appointments")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ResponseEntity<?> receptionBookAppointment(
            @Valid @RequestBody ReceptionBookingRequest request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        Doctor doctor = doctors.findByIdForUpdate(request.doctorId())
                .filter(d -> d.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found or inactive"
                ));

        if (!request.appointmentTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment time must be in the future"
            );
        }

        DoctorAvailability.ensureAvailable(
                doctor,
                request.appointmentTime()
        );

        boolean slotTaken = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        doctor.id,
                        request.appointmentTime(),
                        Appointment.Status.CANCELLED
                );

        if (slotTaken) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot unavailable at the requested time"
            );
        }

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
        appt.receptionConsentAt = java.time.Instant.now();

        appointments.save(appt);

        // Create pending payment

        Payment payment = new Payment();
        payment.patient = patient;
        payment.appointment = appt;
        payment.amount = doctor.consultationFee != null
                ? doctor.consultationFee
                : new BigDecimal("2500.00");

        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payment.createdAt = LocalDateTime.now();

        payments.save(payment);

        auditLogService.logWithStatus(
                "RECEPTION_BOOK",
                "APPOINTMENT",
                appt.id,
                "Reception booked appointment #" + appt.id +
                        " for patient " + patient.patientId +
                        " (Channel #" + channelNumber + ")",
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

    public record ReceptionRescheduleRequest(
            @NotNull LocalDateTime appointmentTime,
            @NotBlank @Size(max = 1000) String reason
    ) {}

    @PatchMapping("/api/reception/appointments/{id}/reschedule")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Object> receptionRescheduleAppointment(
            @PathVariable Long id,
            @Valid @RequestBody ReceptionRescheduleRequest request) {

        Long doctorId = appointments.findDoctorIdById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"
                ));

        Doctor doctor = doctors.findByIdForUpdate(doctorId)
                .filter(d -> d.active)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found or inactive"
                ));

        Appointment appointment = appointments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"
                ));

        if (appointment.status != Appointment.Status.BOOKED &&
                appointment.status != Appointment.Status.CONFIRMED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be rescheduled"
            );
        }

        if (!request.appointmentTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
            );
        }

        DoctorAvailability.ensureAvailable(
                doctor,
                request.appointmentTime()
        );

        boolean slotTaken = appointments
                .existsByDoctorIdAndAppointmentTimeAndStatusNot(
                        doctor.id,
                        request.appointmentTime(),
                        Appointment.Status.CANCELLED
                );

        if (slotTaken &&
                !appointment.appointmentTime.equals(
                        request.appointmentTime())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment slot unavailable at the requested time"
            );
        }

        LocalDate newDate = request.appointmentTime().toLocalDate();

        long count = appointments.countByDoctorIdAndAppointmentTimeBetween(
                doctor.id,
                newDate.atStartOfDay(),
                newDate.plusDays(1).atStartOfDay()
        );

        if (appointment.appointmentTime.toLocalDate().equals(newDate)) {
            count--;
        }

        appointment.channelNumber = (int) count + 1;
        appointment.appointmentTime = request.appointmentTime();
        appointment.status = Appointment.Status.BOOKED;

        appointments.save(appointment);

        auditLogService.logWithStatus(
                "RECEPTION_RESCHEDULE",
                "APPOINTMENT",
                appointment.id,
                "Reception rescheduled appointment #" +
                        appointment.id +
                        " to " + request.appointmentTime() +
                        "; reason: " + request.reason().trim(),
                "SUCCESS"
        );

        return Map.of(
                "id", appointment.id,
                "channelNumber", appointment.channelNumber,
                "status", appointment.status.name(),
                "message", "Appointment rescheduled successfully"
        );
    }

    @PatchMapping("/api/reception/appointments/{id}/status")
    @Transactional
    public Map<String, Object> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdate request) {

        Appointment appointment = appointments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"
                ));

        if (!isAllowedAppointmentTransition(
                appointment.status,
                request.status()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot transition from " +
                            appointment.status + " to " + request.status()
            );
        }

        if (request.status() == Appointment.Status.CHECKED_IN &&
                !appointment.appointmentTime.toLocalDate()
                        .equals(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointments can only be checked in on their scheduled date"
            );
        }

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

    private boolean isAllowedAppointmentTransition(
            Appointment.Status current,
            Appointment.Status next) {

        if (current == next) return true;

        return switch (current) {

            case BOOKED ->
                    next == Appointment.Status.CONFIRMED ||
                    next == Appointment.Status.CHECKED_IN ||
                    next == Appointment.Status.CANCELLED;

            case CONFIRMED ->
                    next == Appointment.Status.CHECKED_IN ||
                    next == Appointment.Status.CANCELLED;

            case CHECKED_IN ->
                    next == Appointment.Status.COMPLETED ||
                    next == Appointment.Status.CANCELLED;

            case COMPLETED, CANCELLED -> false;
        };
    }

    // Payment management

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

    public record CashPaymentConfirmation(
            @NotNull @AssertTrue Boolean cashReceived,
            @NotNull @DecimalMin("0.01") BigDecimal amountReceived,
            @NotBlank @Size(max = 80) String receiptReference
    ) {}

    @GetMapping("/api/reception/payments")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> allPayments() {

        return payments.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toPaymentView)
                .toList();
    }

    @PostMapping("/api/reception/payments")
    @Transactional
    public ResponseEntity<?> createPayment(
            @Valid @RequestBody ReceptionPaymentCreate request) {

        Patient patient = patients.findById(request.patientId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        Appointment appointment = null;

        if (request.appointmentId() != null) {

            appointment = appointments.findById(request.appointmentId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Appointment not found"
                    ));

            if (!appointment.patient.id.equals(patient.id)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belong to patient"
                );
            }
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
                "Created bill of LKR " + payment.amount +
                        " for patient " + patient.patientId,
                "SUCCESS"
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toPaymentView(payment));
    }

    @PatchMapping("/api/reception/payments/{id}/status")
    @Transactional
    public Map<String, Object> updatePaymentStatus(
            @PathVariable Long id,
            @Valid @RequestBody ReceptionPaymentStatusUpdate request) {

        Payment payment = payments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"
                ));

        if (payment.status != Payment.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment is no longer pending"
            );
        }

        if (request.status() == Payment.Status.PAID) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment confirmation is not available; payments cannot be marked paid manually"
            );
        }

        if (request.status() != Payment.Status.FAILED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reception can only record a pending payment as failed until confirmation is available"
            );
        }

        payment.status = request.status();

        if (request.transactionReference() != null &&
                !request.transactionReference().isBlank()) {

            payment.transactionReference =
                    request.transactionReference().trim();

        } else if (payment.transactionReference == null ||
                payment.transactionReference.isBlank()) {

            payment.transactionReference = "RCPT-" + payment.id;
        }

        if (payment.status == Payment.Status.PAID) {
            payment.paidAt = LocalDateTime.now();
        }

        payments.save(payment);

        auditLogService.logWithStatus(
                "PAYMENT_UPDATE",
                "PAYMENT",
                payment.id,
                "Payment #" + payment.id +
                        " updated to " + payment.status,
                "SUCCESS"
        );

        return toPaymentView(payment);
    }

    @PostMapping("/api/reception/payments/{id}/cash-confirmation")
    @Transactional
    public Map<String, Object> confirmCashPayment(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody CashPaymentConfirmation request) {

        requireActiveCashier(jwt);

        Payment payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"
                ));

        if (payment.status != Payment.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment is no longer pending"
            );
        }

        if (request.amountReceived().compareTo(payment.amount) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount received must match the outstanding payment amount"
            );
        }

        String receiptReference = request.receiptReference()
                .trim()
                .toUpperCase(Locale.ROOT);

        String transactionReference = "CASH-" + receiptReference;

        if (payments.findByTransactionReference(
                transactionReference).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Receipt reference has already been used"
            );
        }

        payment.status = Payment.Status.PAID;
        payment.transactionReference = transactionReference;
        payment.paidAt = LocalDateTime.now();

        payments.save(payment);

        auditLogService.logWithStatus(
                "CASH_PAYMENT_CONFIRMED",
                "PAYMENT",
                payment.id,
                "Cash receipt " + receiptReference +
                        " confirmed for LKR " + payment.amount,
                "SUCCESS"
        );

        return toPaymentView(payment);
    }

    private void requireActiveCashier(Jwt jwt) {

        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        final Long userId;

        try {
            userId = Long.valueOf(jwt.getSubject());

        } catch (NumberFormatException exception) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authentication token"
            );
        }

        Staff cashier = staff.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Active receptionist account required"
                ));

        if (!cashier.active ||
                cashier.user.role != User.Role.RECEPTIONIST) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Active receptionist account required"
            );
        }
    }

    // Doctor management

    public record NewDoctor(
            @NotBlank String name,
            @NotBlank @Email String email,
            String phone,
            String specialty,
            String department,
            String room,
            String schedule,
            String availableDays,
            BigDecimal consultationFee,
            Boolean active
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

    @GetMapping("/api/admin/doctors")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> adminListDoctors() {

        return doctors.findAll()
                .stream()
                .map(this::toDoctorAdminView)
                .toList();
    }

    @PostMapping("/api/admin/doctors")
    @Transactional
    public ResponseEntity<?> createDoctor(
            @Valid @RequestBody NewDoctor request) {

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user with this email address already exists"
            );
        }

        String generatedPassword = temporaryPasswords.generate();

        User user = new User();
        user.fullName = request.name().trim();
        user.email = email;
        user.phone = request.phone() == null
                ? null
                : request.phone().trim();

        user.passwordHash = encoder.encode(generatedPassword);
        user.role = User.Role.DOCTOR;
        user.enabled = true;

        users.save(user);

        user.staffId = "STF-" + String.format("%05d", user.id);

        users.save(user);

        Staff staffProfile = new Staff();
        staffProfile.user = user;
        staffProfile.department = request.department();
        staffProfile.designation = request.specialty();
        staffProfile.active =
                request.active() == null || request.active();

        staff.save(staffProfile);

        Doctor doctor = new Doctor();
        doctor.user = user;
        doctor.name = request.name().trim();
        doctor.specialty = request.specialty();
        doctor.department = request.department();
        doctor.room = request.room();

        doctor.schedule = request.schedule() != null
                ? request.schedule()
                : "Mon - Fri: 09:00 - 13:00";

        doctor.availableDays = request.availableDays() != null
                ? request.availableDays()
                : "Mon, Tue, Wed, Thu, Fri";

        doctor.consultationFee = request.consultationFee() != null
                ? request.consultationFee()
                : new BigDecimal("2500.00");

        doctor.active =
                request.active() == null || request.active();

        doctors.save(doctor);

        auditLogService.logWithStatus(
                "CREATE",
                "DOCTOR",
                doctor.id,
                "Created doctor profile for " + doctor.name,
                "SUCCESS"
        );

        Map<String, Object> response = toDoctorAdminView(doctor);

        response.put("userId", user.id);
        response.put("staffId", user.staffId);
        response.put("email", user.email);
        response.put("generatedPassword", generatedPassword);

        response.put(
                "message",
                "Doctor account created. Copy the generated password now; it cannot be viewed again."
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    @PutMapping("/api/admin/doctors/{id}")
    @Transactional
    public Map<String, Object> updateDoctor(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDoctor request) {

        Doctor doctor = doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        if (doctor.user != null) {
            staff.findByUserId(doctor.user.id).ifPresent(this::requireCurrentStaff);
        }

        if (request.name() != null) {
            doctor.name = request.name().trim();
        }

        if (request.specialty() != null) {
            doctor.specialty = request.specialty();
        }

        if (request.department() != null) {
            doctor.department = request.department();
        }

        if (request.room() != null) {
            doctor.room = request.room();
        }

        if (request.schedule() != null) {
            doctor.schedule = request.schedule();
        }

        if (request.availableDays() != null) {
            doctor.availableDays = request.availableDays();
        }

        if (request.consultationFee() != null) {
            doctor.consultationFee = request.consultationFee();
        }

        if (request.active() != null) {
            doctor.active = request.active();
        }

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

    @PatchMapping("/api/admin/doctors/{id}/status")
    @Transactional
    public Map<String, Object> toggleDoctorStatus(
            @PathVariable Long id) {

        Doctor doctor = doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        if (doctor.user != null) {
            staff.findByUserId(doctor.user.id).ifPresent(this::requireCurrentStaff);
        }

        doctor.active = !doctor.active;

        doctors.save(doctor);

        return Map.of(
                "id", doctor.id,
                "active", doctor.active,
                "message", "Doctor status updated"
        );
    }

    // Staff management

    public record NewStaff(
            @NotBlank @Size(max = 255) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @NotNull User.Role role,
            @Size(max = 255) String department,
            @Size(max = 255) String designation,
            @Size(max = 40) String phone,
            Boolean active,
            LocalDate dateOfBirth,
            @Size(max = 50) String gender,
            @Size(max = 255) String address,
            @Size(max = 255) String emergencyContactName,
            @Size(max = 40) String emergencyContactNumber,
            LocalDate startDate,
            @Size(max = 100) String employmentType,
            @Size(max = 100) String shift
    ) {}

    public record UpdateStaff(
            @Size(max = 255) String fullName,
            @Size(max = 40) String phone,
            @Size(max = 255) String department,
            @Size(max = 255) String designation,
            User.Role role,
            @Email @Size(max = 255) String email,
            Boolean active,
            Boolean enabled,
            LocalDate dateOfBirth,
            @Size(max = 50) String gender,
            @Size(max = 255) String address,
            @Size(max = 255) String emergencyContactName,
            @Size(max = 40) String emergencyContactNumber,
            LocalDate startDate,
            @Size(max = 100) String employmentType,
            @Size(max = 100) String shift
    ) {}

    // Create staff account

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

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists"
            );
        }

        if (request.dateOfBirth() != null &&
                request.dateOfBirth().isAfter(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date of birth cannot be in the future"
            );
        }

        String generatedPassword = temporaryPasswords.generate();

        User user = new User();

        user.fullName = request.fullName().trim();
        user.email = email;

        user.phone = request.phone() != null
                ? request.phone().trim()
                : null;

        user.passwordHash = encoder.encode(generatedPassword);
        user.role = request.role();
        user.enabled = true;

        users.save(user);

        // Generate permanent staff ID

        user.staffId = "STF-" + String.format("%05d", user.id);

        users.save(user);

        // Save complete staff profile

        Staff profile = new Staff();

        profile.user = user;
        profile.department = request.department();
        profile.designation = request.designation();

        profile.active =
                request.active() == null || request.active();

        profile.dateOfBirth = request.dateOfBirth();
        profile.gender = request.gender();
        profile.address = request.address();

        profile.emergencyContactName =
                request.emergencyContactName();

        profile.emergencyContactNumber =
                request.emergencyContactNumber();

        profile.startDate = request.startDate();
        profile.employmentType = request.employmentType();
        profile.shift = request.shift();

        staff.save(profile);

        // Create doctor profile when required

        if (user.role == User.Role.DOCTOR) {

            if (doctors.findByUserId(user.id).isEmpty()) {

                Doctor doctor = new Doctor();

                doctor.user = user;

                doctor.name = user.fullName.startsWith("Dr.")
                        ? user.fullName
                        : "Dr. " + user.fullName;

                doctor.specialty = request.designation() != null
                        ? request.designation()
                        : "Consultant";

                doctor.department = request.department() != null
                        ? request.department()
                        : "OPD";

                doctor.room = "Consultation Room";
                doctor.active = profile.active;

                doctors.save(doctor);
            }
        }

        auditLogService.logWithStatus(
                "CREATE",
                "STAFF",
                profile.id,
                "Created staff account " + user.staffId +
                        " (" + user.role + ")",
                "SUCCESS"
        );

        Map<String, Object> response = toStaffView(profile);

        response.put("generatedPassword", generatedPassword);

        response.put(
                "message",
                "Staff account created. Copy the generated password now; it cannot be viewed again."
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // Load all staff members

    @GetMapping("/api/admin/staff")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listStaff() {

        return staff.findAll()
                .stream()
                .filter(profile -> !profile.archived)
                .map(this::toStaffView)
                .toList();
    }

    // Load existing staff details

    @GetMapping("/api/admin/staff/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getStaffById(
            @PathVariable Long id) {

        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

        return toStaffView(profile);
    }

    // Update and save staff details

    @PutMapping("/api/admin/staff/{id}")
    @Transactional
    public Map<String, Object> updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaff request) {

        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

        requireCurrentStaff(profile);

        if (request.role() == User.Role.PATIENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Staff role required (cannot be PATIENT)"
            );
        }

        User.Role previousRole = profile.user.role;

        // Update personal information

        if (request.fullName() != null) {

            if (request.fullName().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Full name is required"
                );
            }

            profile.user.fullName = request.fullName().trim();
        }

        if (request.email() != null) {

            String email = request.email()
                    .trim()
                    .toLowerCase(Locale.ROOT);

            if (email.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Email is required"
                );
            }

            if (!email.equalsIgnoreCase(profile.user.email) &&
                    users.existsByEmailIgnoreCase(email)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Email already exists"
                );
            }

            profile.user.email = email;
        }

        if (request.phone() != null) {
            profile.user.phone = request.phone().trim();
        }

        if (request.dateOfBirth() != null) {

            if (request.dateOfBirth().isAfter(LocalDate.now())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Date of birth cannot be in the future"
                );
            }

            profile.dateOfBirth = request.dateOfBirth();
        }

        if (request.gender() != null) {
            profile.gender = request.gender().trim();
        }

        if (request.address() != null) {
            profile.address = request.address().trim();
        }

        // Update emergency contact information

        if (request.emergencyContactName() != null) {

            profile.emergencyContactName =
                    request.emergencyContactName().trim();
        }

        if (request.emergencyContactNumber() != null) {

            profile.emergencyContactNumber =
                    request.emergencyContactNumber().trim();
        }

        // Update employment information

        if (request.department() != null) {
            profile.department = request.department().trim();
        }

        if (request.designation() != null) {
            profile.designation = request.designation().trim();
        }

        if (request.startDate() != null) {
            profile.startDate = request.startDate();
        }

        if (request.employmentType() != null) {
            profile.employmentType = request.employmentType().trim();
        }

        if (request.shift() != null) {
            profile.shift = request.shift().trim();
        }

        // Update account settings

        if (request.role() != null) {
            profile.user.role = request.role();
        }

        if (request.active() != null) {
            profile.active = request.active();
        }

        if (request.enabled() != null) {
            profile.user.enabled = request.enabled();
        }

        // Keep the existing staff ID unchanged

        if (profile.user.staffId == null ||
                profile.user.staffId.isBlank()) {

            profile.user.staffId =
                    "STF-" + String.format("%05d", profile.user.id);
        }

        // Synchronize doctor profile

        if (profile.user.role == User.Role.DOCTOR) {

            Doctor doctor = doctors.findByUserId(profile.user.id)
                    .orElseGet(() -> {

                        Doctor created = new Doctor();

                        created.user = profile.user;

                        created.name =
                                profile.user.fullName.startsWith("Dr.")
                                        ? profile.user.fullName
                                        : "Dr. " + profile.user.fullName;

                        created.room = "Consultation Room";

                        created.specialty =
                                profile.designation != null
                                        ? profile.designation
                                        : "Consultant";

                        created.department =
                                profile.department != null
                                        ? profile.department
                                        : "OPD";

                        return created;
                    });

            doctor.name =
                    profile.user.fullName.startsWith("Dr.")
                            ? profile.user.fullName
                            : "Dr. " + profile.user.fullName;

            if (request.department() != null) {
                doctor.department = profile.department;
            }

            if (request.designation() != null) {
                doctor.specialty = profile.designation;
            }

            doctor.active = profile.active;

            doctors.save(doctor);

        } else if (previousRole == User.Role.DOCTOR) {

            doctors.findByUserId(profile.user.id)
                    .ifPresent(doctor -> {

                        doctor.active = false;

                        doctors.save(doctor);
                    });
        }

        // Persist updated information

        users.save(profile.user);

        staff.save(profile);

        auditLogService.logWithStatus(
                "UPDATE",
                "STAFF",
                profile.id,
                "Updated staff profile " + profile.user.staffId +
                        (previousRole != profile.user.role
                                ? " role from " + previousRole +
                                " to " + profile.user.role
                                : ""),
                "SUCCESS"
        );

        Map<String, Object> response = toStaffView(profile);

        response.put(
                "message",
                "Staff details updated successfully"
        );

        return response;
    }

    // Activate or deactivate staff

    @PatchMapping("/api/admin/staff/{id}/deactivate")
    @Transactional
    public Map<String, Object> deactivateStaff(
            @PathVariable Long id) {

        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

        requireCurrentStaff(profile);

        profile.active = !profile.active;
        profile.user.enabled = profile.active;
        users.save(profile.user);

        staff.save(profile);

        if (profile.user.role == User.Role.DOCTOR) {

            doctors.findByUserId(profile.user.id)
                    .ifPresent(doctor -> {

                        doctor.active = profile.active;

                        doctors.save(doctor);
                    });
        }

        auditLogService.logWithStatus(
                "STATUS_CHANGE",
                "STAFF",
                profile.id,
                "Staff member " + profile.user.staffId +
                        " active status set to " + profile.active,
                "SUCCESS"
        );

        return Map.of(
                "id", profile.id,
                "active", profile.active,
                "message", profile.active
                        ? "Staff account activated"
                        : "Staff account deactivated"
        );
    }

    // Reset staff password

    @PostMapping("/api/admin/staff/{id}/reset-password")
    @Transactional
    public Map<String, Object> resetStaffPassword(
            @PathVariable Long id) {

        Staff profile = staff.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

        requireCurrentStaff(profile);

        String generatedPassword = temporaryPasswords.generate();

        profile.user.passwordHash =
                encoder.encode(generatedPassword);

        users.save(profile.user);

        auditLogService.logWithStatus(
                "RESET_PASSWORD",
                "STAFF",
                profile.id,
                "Admin generated a replacement password for " +
                        profile.user.staffId,
                "SUCCESS"
        );

        return Map.of(
                "id", profile.id,
                "staffId", profile.user.staffId,
                "email", profile.user.email,
                "role", profile.user.role.name(),
                "generatedPassword", generatedPassword,
                "message",
                "Password reset. Copy the generated password now; it cannot be viewed again."
        );
    }

    // Load all users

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

    // Convert patient details

    private Map<String, Object> toPatientSummary(Patient patient) {

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("id", patient.id);

        result.put(
                "patientId",
                patient.patientId != null
                        ? patient.patientId
                        : "PID-" + String.format("%04d", patient.id)
        );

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

    // Convert payment details

    private Map<String, Object> toPaymentView(Payment p) {

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("id", p.id);
        result.put("patientId", p.patient.id);
        result.put("patientCode", p.patient.patientId);
        result.put("patientName", p.patient.user.fullName);

        result.put(
                "appointmentId",
                p.appointment != null
                        ? p.appointment.id
                        : null
        );

        result.put("amount", p.amount);
        result.put("currency", p.currency);
        result.put("status", p.status.name());

        result.put(
                "transactionReference",
                p.transactionReference != null &&
                        p.transactionReference.startsWith("PAYHERE-ORDER-")
                        ? null
                        : p.transactionReference
        );

        result.put("createdAt", p.createdAt);
        result.put("paidAt", p.paidAt);

        return result;
    }

    // Convert doctor details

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

    // Convert complete staff details

    private Map<String, Object> toStaffView(Staff profile) {

        Map<String, Object> result = new LinkedHashMap<>();

        String staffId = profile.user.staffId != null &&
                !profile.user.staffId.isBlank()
                ? profile.user.staffId
                : "STF-" + String.format("%05d", profile.user.id);

        result.put("id", profile.id);
        result.put("userId", profile.user.id);

        result.put("staffId", staffId);
        result.put("employeeId", staffId);

        result.put("fullName", profile.user.fullName);
        result.put("email", profile.user.email);
        result.put("phone", profile.user.phone);

        result.put("dateOfBirth", profile.dateOfBirth);
        result.put("gender", profile.gender);
        result.put("address", profile.address);

        result.put(
                "emergencyContactName",
                profile.emergencyContactName
        );

        result.put(
                "emergencyContactNumber",
                profile.emergencyContactNumber
        );

        result.put("role", profile.user.role.name());
        result.put("department", profile.department);
        result.put("designation", profile.designation);

        result.put("startDate", profile.startDate);
        result.put("employmentType", profile.employmentType);
        result.put("shift", profile.shift);

        result.put("active", profile.active);
        result.put("enabled", profile.user.enabled);
        result.put("archived", profile.archived);
        result.put("archivedAt", profile.archivedAt);
        result.put("archiveReason", profile.archiveReason);
        result.put("restoredAt", profile.restoredAt);

        result.put(
                "status",
                profile.archived ? "Former Staff" : profile.active ? "Active" : "Inactive"
        );

        return result;
    }
    private void requireCurrentStaff(Staff profile) {
        if (profile.archived) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Restore former staff before modifying the account");
        }
    }
}
