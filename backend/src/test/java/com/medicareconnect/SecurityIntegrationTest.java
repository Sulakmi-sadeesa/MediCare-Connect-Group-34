package com.medicareconnect;

import com.medicareconnect.entity.MedicalReport;
import com.medicareconnect.entity.DispensingRecord;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Appointment;
import com.medicareconnect.entity.Medicine;
import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.Payment;
import com.medicareconnect.entity.Prescription;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.DispensingRecordRepository;
import com.medicareconnect.repository.AppointmentRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.MedicineRepository;
import com.medicareconnect.repository.MedicalReportRepository;
import com.medicareconnect.repository.PatientRepository;
import com.medicareconnect.repository.PaymentRepository;
import com.medicareconnect.repository.PrescriptionRepository;
import com.medicareconnect.repository.StaffRepository;
import com.medicareconnect.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import static org.hamcrest.Matchers.is;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private StaffRepository staff;

    @Autowired
    private PatientRepository patients;

    @Autowired
    private MedicalReportRepository reports;

    @Autowired
    private PasswordEncoder passwords;

    @Autowired
    private DoctorRepository doctors;

    @Autowired
    private MedicineRepository medicines;

    @Autowired
    private PrescriptionRepository prescriptions;

    @Autowired
    private DispensingRecordRepository dispensing;

    @Autowired
    private AppointmentRepository appointments;

    @Autowired
    private PaymentRepository payments;

    @MockBean
    private com.medicareconnect.service.SmsSender smsSender;

    @Test
    void healthEndpointIsPublicAndAiEndpointIsNotExposed() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.database", is("UP")));

        mockMvc.perform(post("/api/ai/chat")
                        .contentType("application/json")
                        .content("{\"message\":\"What are the clinic hours?\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void passwordRecoveryRequiresSmsOtpThenChangesPasswordOnce() throws Exception {
        String email = "reset-" + UUID.randomUUID() + "@example.test";
        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("""
                                {"fullName":"Password Reset Patient","email":"%s",
                                 "phone":"0771234567","password":"SecureTest!2026"}
                                """.formatted(email)))
                .andExpect(status().isCreated());

        org.mockito.Mockito.when(smsSender.isConfigured()).thenReturn(true);
        MvcResult request = mockMvc.perform(post("/api/auth/password-reset/request")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s"}
                                """.formatted(email)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.challengeId").exists())
                .andExpect(jsonPath("$.message").exists())
                .andReturn();

        String challengeId = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(request.getResponse().getContentAsString())
                .get("challengeId")
                .asText();
        org.mockito.ArgumentCaptor<String> messageCaptor =
                org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(smsSender).send(
                org.mockito.ArgumentMatchers.eq("94771234567"),
                messageCaptor.capture()
        );
        java.util.regex.Matcher codeMatch = java.util.regex.Pattern
                .compile("password reset code: (\\d{6})")
                .matcher(messageCaptor.getValue());
        org.junit.jupiter.api.Assertions.assertTrue(codeMatch.find());
        String code = codeMatch.group(1);

        String incorrectCode = code.equals("000000") ? "000001" : "000000";
        mockMvc.perform(post("/api/auth/password-reset/verify")
                        .contentType("application/json")
                        .content("""
                                {"challengeId":"%s","code":"%s"}
                                """.formatted(challengeId, incorrectCode)))
                .andExpect(status().isUnauthorized());

        MvcResult verified = mockMvc.perform(post("/api/auth/password-reset/verify")
                        .contentType("application/json")
                        .content("""
                                {"challengeId":"%s","code":"%s"}
                                """.formatted(challengeId, code)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resetToken").exists())
                .andReturn();
        String resetToken = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(verified.getResponse().getContentAsString())
                .get("resetToken")
                .asText();

        mockMvc.perform(post("/api/auth/password-reset/confirm")
                        .contentType("application/json")
                        .content("""
                                {"challengeId":"%s","resetToken":"%s",
                                 "newPassword":"NewSecure!2026"}
                                """.formatted(challengeId, resetToken)))
                .andExpect(status().isOk());

        User updated = users.findByEmailIgnoreCase(email).orElseThrow();
        org.junit.jupiter.api.Assertions.assertTrue(
                passwords.matches("NewSecure!2026", updated.passwordHash)
        );
        org.junit.jupiter.api.Assertions.assertFalse(
                passwords.matches("SecureTest!2026", updated.passwordHash)
        );

        mockMvc.perform(post("/api/auth/password-reset/confirm")
                        .contentType("application/json")
                        .content("""
                                {"challengeId":"%s","resetToken":"%s",
                                 "newPassword":"ReplayAttempt!2026"}
                                """.formatted(challengeId, resetToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void diagnosticWorklistRequiresDepartmentRole() throws Exception {
        User labUser = new User();
        labUser.fullName = "Worklist Lab User";
        labUser.email = "worklist-lab-" + UUID.randomUUID() + "@example.test";
        labUser.passwordHash = passwords.encode("SecureTest!2026");
        labUser.role = User.Role.LAB;
        users.saveAndFlush(labUser);

        Staff labProfile = new Staff();
        labProfile.user = labUser;
        labProfile.department = "Laboratory";
        labProfile.active = true;
        staff.saveAndFlush(labProfile);

        mockMvc.perform(get("/api/department/test-requests")
                        .param("department", "LAB"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/department/test-requests")
                        .param("department", "LAB")
                        .with(jwt().jwt(builder -> builder
                                .subject("1")
                                .claim("roles", List.of("PATIENT")))
                                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/department/test-requests")
                        .param("department", "LAB")
                        .with(jwt().jwt(builder -> builder
                                .subject(labUser.id.toString())
                                .claim("roles", List.of("LAB")))
                                .authorities(new SimpleGrantedAuthority("ROLE_LAB"))))
                .andExpect(status().isOk());
    }

    @Test
    void legacyStaffLoginAndQrAliasesAreMappedAndProtected() throws Exception {
        mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("{\"staffId\":\"REC001\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/patients/qr/resolve")
                        .contentType("application/json")
                        .content("{\"qrToken\":\"00000000-0000-0000-0000-000000000000\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/staff/change-password")
                        .contentType("application/json")
                        .content("{\"currentPassword\":\"old\",\"newPassword\":\"newpassword\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void patientRegistrationQrScanAndJourneyCompleteThroughAuthenticatedApis() throws Exception {
        String email = "journey-" + UUID.randomUUID() + "@example.test";
        MvcResult registration = mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("""
                                {"fullName":"Journey Test Patient","email":"%s",
                                 "phone":"0771234567","password":"SecureTest!2026"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();

        com.fasterxml.jackson.databind.ObjectMapper objectMapper =
                new com.fasterxml.jackson.databind.ObjectMapper();
        String patientCode = objectMapper
                .readTree(registration.getResponse().getContentAsString())
                .get("patientId")
                .asText();

        MvcResult patientLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"SecureTest!2026"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn();
        String patientToken = objectMapper
                .readTree(patientLogin.getResponse().getContentAsString())
                .get("token")
                .asText();

        MvcResult qrResponse = mockMvc.perform(get("/api/qr/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId", is(patientCode)))
                .andReturn();
        String qrToken = objectMapper
                .readTree(qrResponse.getResponse().getContentAsString())
                .get("qrToken")
                .asText();

        User receptionist = testUser(User.Role.RECEPTIONIST, "journey-reception");
        receptionist.staffId = "REC" + UUID.randomUUID().toString().replace("-", "");
        receptionist.phone = "+94771234567";
        users.saveAndFlush(receptionist);
        Staff receptionistProfile = new Staff();
        receptionistProfile.user = receptionist;
        receptionistProfile.active = true;
        staff.saveAndFlush(receptionistProfile);

        MvcResult staffLogin = mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"staffId":"%s","password":"SecureTest!2026"}
                                """.formatted(receptionist.staffId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn();
        org.junit.jupiter.api.Assertions.assertEquals(
                "RECEPTIONIST",
                new com.fasterxml.jackson.databind.ObjectMapper()
                        .readTree(staffLogin.getResponse().getContentAsString())
                        .get("role")
                        .asText()
        );
        String staffToken = objectMapper
                .readTree(staffLogin.getResponse().getContentAsString())
                .get("token")
                .asText();

        mockMvc.perform(post("/api/patients/qr/resolve")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType("application/json")
                        .content("""
                                {"qrToken":"%s"}
                                """.formatted(qrToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId", is(patientCode)))
                .andExpect(jsonPath("$.name", is("Journey Test Patient")))
                .andReturn();

        MvcResult checkIn = mockMvc.perform(post("/api/staff/journey/check-in")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType("application/json")
                        .content("""
                                {"qrToken":"%s","department":"RECEPTION",
                                 "notes":"Integration workflow"}
                                """.formatted(qrToken)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.patientName", is("Journey Test Patient")))
                .andExpect(jsonPath("$.department", is("RECEPTION")))
                .andExpect(jsonPath("$.status", is("CHECKED_IN")))
                .andReturn();
        String journeyId = objectMapper
                .readTree(checkIn.getResponse().getContentAsString())
                .get("id")
                .asText();

        mockMvc.perform(get("/api/patients/journey/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status", is("CHECKED_IN")));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/staff/journey/{id}/status", journeyId)
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType("application/json")
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("IN_PROGRESS")));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/staff/journey/{id}/status", journeyId)
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType("application/json")
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("COMPLETED")));

        mockMvc.perform(get("/api/patients/journey/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status", is("COMPLETED")));
    }

    @Test
    void patientRegistrationAndProfileUpdatesPersistInDatabase() throws Exception {
        String email = "profile-" + UUID.randomUUID() + "@example.test";
        String registration = """
                {"fullName":"Profile Test Patient","email":"%s",
                 "phone":"+94770000000","password":"SecureTest!2026"}
                """.formatted(email);

        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content(registration))
                .andExpect(status().isCreated());

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"SecureTest!2026"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn();

        String token = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(login.getResponse().getContentAsString())
                .get("token")
                .asText();

        String profileUpdate = """
                {"fullName":"Updated Profile Name","phone":"+94771112222","gender":"Female",
                 "address":"Updated address","dateOfBirth":"1990-05-12",
                 "bloodGroup":"A+","allergies":"None"}
                """;

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/patients/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"fullName":" "}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/patients/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content(profileUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Updated Profile Name")))
                .andExpect(jsonPath("$.address", is("Updated address")));

        mockMvc.perform(get("/api/patients/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Updated Profile Name")))
                .andExpect(jsonPath("$.phone", is("+94771112222")))
                .andExpect(jsonPath("$.bloodGroup", is("A+")))
                .andExpect(jsonPath("$.allergies", is("None")));

        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"+94771112222","password":"SecureTest!2026"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists());
    }

    @Test
    @Transactional
    void appointmentBookingUsesPublishedAvailabilityAndRejectsDuplicateSlots() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "booking-patient");
        users.saveAndFlush(patientUser);

        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        Doctor doctor = new Doctor();
        doctor.name = "Booking Test Doctor";
        doctor.specialty = "General Physician";
        doctor.schedule = "Mon-Fri: 09:00 - 10:30";
        doctor.active = true;
        doctors.saveAndFlush(doctor);

        Doctor secondDoctor = new Doctor();
        secondDoctor.name = "Second Booking Test Doctor";
        secondDoctor.specialty = "General Physician";
        secondDoctor.schedule = "Mon-Fri: 09:00 - 10:30";
        secondDoctor.active = true;
        doctors.saveAndFlush(secondDoctor);

        LocalDate appointmentDate = LocalDate.now().plusDays(1);
        while (appointmentDate.getDayOfWeek() == DayOfWeek.SATURDAY ||
                appointmentDate.getDayOfWeek() == DayOfWeek.SUNDAY) {
            appointmentDate = appointmentDate.plusDays(1);
        }

        mockMvc.perform(get(
                        "/api/appointments/doctors/{doctorId}/availability",
                        doctor.id
                )
                        .param("date", appointmentDate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].time", is("09:00")))
                .andExpect(jsonPath("$[1].time", is("09:30")))
                .andExpect(jsonPath("$[2].time", is("10:00")));

        String request = """
                {"doctorId":%d,"appointmentTime":"%sT09:30:00",
                 "service":"General Consultation","notes":"Integration test"}
                """.formatted(doctor.id, appointmentDate);
        var patientJwt = jwt().jwt(builder -> builder
                        .subject(patientUser.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        mockMvc.perform(post("/api/appointments")
                        .with(patientJwt)
                        .contentType("application/json")
                        .content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.doctorId", is(doctor.id.intValue())))
                .andExpect(jsonPath("$.status", is("BOOKED")));

        mockMvc.perform(post("/api/appointments")
                        .with(patientJwt)
                        .contentType("application/json")
                        .content(request))
                .andExpect(status().isConflict());

        String secondDoctorRequest = """
                {"doctorId":%d,"appointmentTime":"%sT10:00:00",
                 "service":"General Consultation","notes":"Second same-day booking"}
                """.formatted(secondDoctor.id, appointmentDate);
        mockMvc.perform(post("/api/appointments")
                        .with(patientJwt)
                        .contentType("application/json")
                        .content(secondDoctorRequest))
                .andExpect(status().isConflict());

        List<Appointment> saved =
                appointments.findByDoctorIdOrderByAppointmentTimeAsc(doctor.id);
        org.junit.jupiter.api.Assertions.assertEquals(1, saved.size());
        org.junit.jupiter.api.Assertions.assertEquals(
                LocalDateTime.of(appointmentDate, LocalTime.of(9, 30)),
                saved.get(0).appointmentTime
        );
    }

    @Test
    @Transactional
    void patientCanOnlyRescheduleAndCancelTheirOwnActiveAppointment() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "appointment-owner");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        User otherUser = testUser(User.Role.PATIENT, "appointment-other");
        users.saveAndFlush(otherUser);
        Patient otherPatient = new Patient();
        otherPatient.user = otherUser;
        otherPatient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(otherPatient);

        Doctor doctor = new Doctor();
        doctor.name = "Appointment Change Doctor";
        doctor.schedule = "Mon-Fri: 09:00 - 10:30";
        doctor.active = true;
        doctors.saveAndFlush(doctor);

        LocalDate appointmentDate = LocalDate.now().plusDays(1);
        while (appointmentDate.getDayOfWeek() == DayOfWeek.SATURDAY ||
                appointmentDate.getDayOfWeek() == DayOfWeek.SUNDAY) {
            appointmentDate = appointmentDate.plusDays(1);
        }

        Appointment appointment = new Appointment();
        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime =
                LocalDateTime.of(appointmentDate, LocalTime.of(9, 0));
        appointment.service = "Consultation";
        appointment.status = Appointment.Status.BOOKED;
        appointments.saveAndFlush(appointment);

        Appointment occupied = new Appointment();
        occupied.patient = otherPatient;
        occupied.doctor = doctor;
        occupied.appointmentTime =
                LocalDateTime.of(appointmentDate, LocalTime.of(10, 0));
        occupied.service = "Consultation";
        occupied.status = Appointment.Status.BOOKED;
        appointments.saveAndFlush(occupied);

        LocalDate otherDate = appointmentDate.plusDays(1);
        while (otherDate.getDayOfWeek() == DayOfWeek.SATURDAY ||
                otherDate.getDayOfWeek() == DayOfWeek.SUNDAY) {
            otherDate = otherDate.plusDays(1);
        }
        Appointment sameDayAppointment = new Appointment();
        sameDayAppointment.patient = patient;
        sameDayAppointment.doctor = doctor;
        sameDayAppointment.appointmentTime =
                LocalDateTime.of(otherDate, LocalTime.of(9, 0));
        sameDayAppointment.service = "Consultation";
        sameDayAppointment.status = Appointment.Status.BOOKED;
        appointments.saveAndFlush(sameDayAppointment);

        var ownerJwt = jwt().jwt(builder -> builder
                        .subject(patientUser.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        var otherJwt = jwt().jwt(builder -> builder
                        .subject(otherUser.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        String rescheduleUrl = "/api/appointments/{id}/reschedule";
        String cancellationUrl = "/api/appointments/{id}/cancel";

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(rescheduleUrl, appointment.id)
                        .with(otherJwt)
                        .contentType("application/json")
                        .content("""
                                {"appointmentTime":"%sT09:30:00"}
                                """.formatted(appointmentDate)))
                .andExpect(status().isForbidden());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(rescheduleUrl, appointment.id)
                        .with(ownerJwt)
                        .contentType("application/json")
                        .content("""
                                {"appointmentTime":"%sT09:30:00"}
                                """.formatted(otherDate)))
                .andExpect(status().isConflict());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(rescheduleUrl, appointment.id)
                        .with(ownerJwt)
                        .contentType("application/json")
                        .content("""
                                {"appointmentTime":"%sT10:00:00"}
                                """.formatted(appointmentDate)))
                .andExpect(status().isConflict());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(rescheduleUrl, appointment.id)
                        .with(ownerJwt)
                        .contentType("application/json")
                        .content("""
                                {"appointmentTime":"%sT09:30:00"}
                                """.formatted(appointmentDate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("BOOKED")))
                .andExpect(jsonPath("$.appointmentTime",
                        is(appointmentDate + "T09:30:00")));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(cancellationUrl, appointment.id)
                        .with(ownerJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CANCELLED")));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch(cancellationUrl, appointment.id)
                        .with(ownerJwt))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/appointments/me")
                        .with(ownerJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", is(2)))
                .andExpect(jsonPath("$[0].id", is(sameDayAppointment.id.intValue())));
    }

    @Test
    @Transactional
    void prescriptionCreationUsesOnlyTheAuthenticatedActiveDoctorAndPatientHistoryIsIsolated()
            throws Exception {
        User doctorUser = testUser(User.Role.DOCTOR, "prescription-doctor");
        users.saveAndFlush(doctorUser);
        Staff doctorStaff = new Staff();
        doctorStaff.user = doctorUser;
        doctorStaff.active = true;
        staff.saveAndFlush(doctorStaff);

        Doctor doctor = new Doctor();
        doctor.user = doctorUser;
        doctor.name = "Prescribing Test Doctor";
        doctor.active = true;
        doctors.saveAndFlush(doctor);

        User otherDoctorUser = testUser(User.Role.DOCTOR, "prescription-other-doctor");
        users.saveAndFlush(otherDoctorUser);
        Staff otherDoctorStaff = new Staff();
        otherDoctorStaff.user = otherDoctorUser;
        otherDoctorStaff.active = true;
        staff.saveAndFlush(otherDoctorStaff);
        Doctor otherDoctor = new Doctor();
        otherDoctor.user = otherDoctorUser;
        otherDoctor.name = "Other Test Doctor";
        otherDoctor.active = true;
        doctors.saveAndFlush(otherDoctor);

        User patientUser = testUser(User.Role.PATIENT, "prescription-patient");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        String requestBody = """
                {"patientId":%d,"instructions":"Follow the written instructions.",
                 "medicines":[{"medicineName":"Example medicine",
                 "dosage":"One tablet","frequency":"Once daily",
                 "durationDays":5,"quantity":5,"notes":"After food"}]}
                """.formatted(patient.id);
        var doctorJwt = jwt().jwt(builder -> builder
                        .subject(doctorUser.id.toString())
                        .claim("roles", List.of("DOCTOR")))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));

        mockMvc.perform(post("/api/clinical/prescriptions")
                        .with(doctorJwt)
                        .contentType("application/json")
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.doctorName", is(doctor.name)));

        org.junit.jupiter.api.Assertions.assertEquals(
                1,
                prescriptions.findByPatientIdOrderByCreatedAtDesc(patient.id).size()
        );
        org.junit.jupiter.api.Assertions.assertEquals(
                doctor.id,
                prescriptions.findByPatientIdOrderByCreatedAtDesc(patient.id)
                        .get(0).doctor.id
        );

        String otherDoctorRequest = """
                {"patientId":%d,"doctorId":%d,"medicines":[
                 {"medicineName":"Example medicine","dosage":"One tablet",
                  "frequency":"Once daily","durationDays":5,"quantity":5}]}
                """.formatted(patient.id, otherDoctor.id);
        mockMvc.perform(post("/api/clinical/prescriptions")
                        .with(doctorJwt)
                        .contentType("application/json")
                        .content(otherDoctorRequest))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/prescriptions/me")
                        .with(jwt().jwt(builder -> builder
                                .subject(patientUser.id.toString())
                                .claim("roles", List.of("PATIENT")))
                                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].doctorName", is(doctor.name)))
                .andExpect(jsonPath("$[0].medicines[0].medicineName",
                        is("Example medicine")));

        User otherPatientUser = testUser(User.Role.PATIENT, "prescription-other-patient");
        users.saveAndFlush(otherPatientUser);
        mockMvc.perform(get("/api/prescriptions/me")
                        .with(jwt().jwt(builder -> builder
                                .subject(otherPatientUser.id.toString())
                                .claim("roles", List.of("PATIENT")))
                                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        User adminUser = testUser(User.Role.ADMIN, "prescription-admin");
        users.saveAndFlush(adminUser);
        Staff adminStaff = new Staff();
        adminStaff.user = adminUser;
        adminStaff.active = true;
        staff.saveAndFlush(adminStaff);
        mockMvc.perform(post("/api/clinical/prescriptions")
                        .with(jwt().jwt(builder -> builder
                                .subject(adminUser.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType("application/json")
                        .content(requestBody))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    void paymentCannotBeMarkedPaidWithoutVerifiedConfirmation() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "payment-patient");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        Payment payment = new Payment();
        payment.patient = patient;
        payment.amount = new java.math.BigDecimal("2500.00");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payments.saveAndFlush(payment);

        User admin = testUser(User.Role.ADMIN, "payment-admin");
        users.saveAndFlush(admin);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/admin/payments/{id}/status", payment.id)
                        .with(jwt().jwt(builder -> builder
                                .subject(admin.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType("application/json")
                        .content("""
                                {"status":"PAID","transactionReference":"unverified-reference"}
                                """))
                .andExpect(status().isConflict());

        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(payment.id).orElseThrow().status
        );
    }

    @Test
    @Transactional
    void payHereCheckoutIsOwnerScopedAndOnlyVerifiedCallbacksSettlePayments()
            throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "payhere-owner");
        patientUser.fullName = "PayHere Test Patient";
        patientUser.phone = "+94770001111";
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        Payment payment = new Payment();
        payment.patient = patient;
        payment.amount = new java.math.BigDecimal("1999.50");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payments.saveAndFlush(payment);

        User otherUser = testUser(User.Role.PATIENT, "payhere-other");
        users.saveAndFlush(otherUser);
        var ownerJwt = jwt().jwt(builder -> builder
                        .subject(patientUser.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        var otherJwt = jwt().jwt(builder -> builder
                        .subject(otherUser.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        String checkoutPath = "/api/payments/{id}/payhere";
        mockMvc.perform(post(checkoutPath, payment.id)
                        .with(ownerJwt)
                        .contentType("application/json")
                        .content("""
                                {"address":"12 Clinic Road","city":"Wadduwa"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkoutUrl",
                        is("https://sandbox.payhere.lk/pay/checkout")))
                .andExpect(jsonPath("$.fields.order_id", is("MC-" + payment.id)))
                .andExpect(jsonPath("$.fields.amount", is("1999.50")))
                .andExpect(jsonPath("$.fields.currency", is("LKR")))
                .andExpect(jsonPath("$.fields.hash").value(
                        checkoutHash("1234567", "MC-" + payment.id,
                                "1999.50", "LKR", "test-payhere-secret")));

        mockMvc.perform(get("/api/payments/me").with(ownerJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].transactionReference")
                       .value(org.hamcrest.Matchers.nullValue()));

        mockMvc.perform(post(checkoutPath, payment.id)
                        .with(otherJwt)
                        .contentType("application/json")
                        .content("""
                                {"address":"12 Clinic Road","city":"Wadduwa"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post(checkoutPath, payment.id)
                        .with(ownerJwt)
                        .contentType("application/json")
                        .content("""
                                {"address":"12 Clinic Road","city":"Wadduwa"}
                                """))
                .andExpect(status().isConflict());

        String callbackPath = "/api/payments/payhere/notify";
        String orderId = "MC-" + payment.id;
        String signature = payHereNotificationHash(
                "1234567",
                orderId,
                "1999.50",
                "LKR",
                "2",
                "test-payhere-secret"
        );
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(callbackPath)
                        .param("merchant_id", "1234567")
                        .param("order_id", orderId)
                        .param("payment_id", "gateway-transaction-123")
                        .param("payhere_amount", "1999.50")
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("md5sig", "00000000000000000000000000000000"))
                .andExpect(status().isUnauthorized());
        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(payment.id).orElseThrow().status
        );

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(callbackPath)
                        .param("merchant_id", "1234567")
                        .param("order_id", orderId)
                        .param("payment_id", "gateway-transaction-123")
                        .param("payhere_amount", "1999.50")
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("md5sig", signature))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.received", is(true)));

        Payment settled = payments.findById(payment.id).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(Payment.Status.PAID, settled.status);
        org.junit.jupiter.api.Assertions.assertEquals(
                "PAYHERE-gateway-transaction-123",
                settled.transactionReference
        );
        org.junit.jupiter.api.Assertions.assertNotNull(settled.paidAt);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(callbackPath)
                        .param("merchant_id", "1234567")
                        .param("order_id", orderId)
                        .param("payment_id", "gateway-transaction-123")
                        .param("payhere_amount", "1999.50")
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("md5sig", signature))
                .andExpect(status().isOk());
        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PAID,
                payments.findById(payment.id).orElseThrow().status
        );

        Payment mismatchedAmount = new Payment();
        mismatchedAmount.patient = patient;
        mismatchedAmount.amount = new java.math.BigDecimal("1500.00");
        mismatchedAmount.currency = "LKR";
        mismatchedAmount.status = Payment.Status.PENDING;
        payments.saveAndFlush(mismatchedAmount);
        String mismatchOrder = "MC-" + mismatchedAmount.id;
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(callbackPath)
                        .param("merchant_id", "1234567")
                        .param("order_id", mismatchOrder)
                        .param("payment_id", "gateway-transaction-999")
                        .param("payhere_amount", "1499.00")
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("md5sig", payHereNotificationHash(
                                "1234567", mismatchOrder, "1499.00", "LKR",
                                "2", "test-payhere-secret")))
                .andExpect(status().isBadRequest());
        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(mismatchedAmount.id).orElseThrow().status
        );
    }

    @Test
    @Transactional
    void receptionistCannotMarkPaymentPaidWithoutVerifiedConfirmation() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "reception-payment-patient");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        Payment payment = new Payment();
        payment.patient = patient;
        payment.amount = new java.math.BigDecimal("2500.00");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payments.saveAndFlush(payment);

        User receptionist = testUser(User.Role.RECEPTIONIST, "payment-receptionist");
        users.saveAndFlush(receptionist);
        Staff receptionistProfile = new Staff();
        receptionistProfile.user = receptionist;
        receptionistProfile.active = true;
        staff.saveAndFlush(receptionistProfile);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/reception/payments/{id}/status", payment.id)
                        .with(jwt().jwt(builder -> builder
                                .subject(receptionist.id.toString())
                                .claim("roles", List.of("RECEPTIONIST")))
                                .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                        .contentType("application/json")
                        .content("""
                                {"status":"PAID","transactionReference":"cash-receipt-1"}
                                """))
                .andExpect(status().isConflict());

        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(payment.id).orElseThrow().status
        );
    }

    @Test
    @Transactional
    void activeReceptionCashierConfirmsOnlyExactCashAmountWithReceiptReference() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "cash-confirmation-patient");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        Payment payment = new Payment();
        payment.patient = patient;
        payment.amount = new java.math.BigDecimal("2500.00");
        payment.currency = "LKR";
        payment.status = Payment.Status.PENDING;
        payments.saveAndFlush(payment);

        User receptionist = testUser(User.Role.RECEPTIONIST, "cash-confirmation-receptionist");
        users.saveAndFlush(receptionist);
        Staff receptionistProfile = new Staff();
        receptionistProfile.user = receptionist;
        receptionistProfile.active = true;
        staff.saveAndFlush(receptionistProfile);

        var cashierJwt = jwt().jwt(builder -> builder
                        .subject(receptionist.id.toString())
                        .claim("roles", List.of("RECEPTIONIST")))
                .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));

        String confirmationUrl =
                "/api/reception/payments/{id}/cash-confirmation";
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(confirmationUrl, payment.id)
                        .with(cashierJwt)
                        .contentType("application/json")
                        .content("""
                                {"cashReceived":true,"amountReceived":2499.99,
                                 "receiptReference":"RCPT-2048"}
                                """))
                .andExpect(status().isBadRequest());
        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(payment.id).orElseThrow().status
        );

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(confirmationUrl, payment.id)
                        .with(cashierJwt)
                        .contentType("application/json")
                        .content("""
                                {"cashReceived":true,"amountReceived":2500.00,
                                 "receiptReference":"RCPT-2048"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PAID")))
                .andExpect(jsonPath("$.transactionReference", is("CASH-RCPT-2048")))
                .andExpect(jsonPath("$.paidAt").isNotEmpty());

        Payment settled = payments.findById(payment.id).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PAID,
                settled.status
        );
        org.junit.jupiter.api.Assertions.assertEquals(
                "CASH-RCPT-2048",
                settled.transactionReference
        );
        mockMvc.perform(get("/api/payments/me")
                        .with(jwt().jwt(builder -> builder
                                .subject(patientUser.id.toString())
                                .claim("roles", List.of("PATIENT")))
                                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].transactionReference", is("CASH-RCPT-2048")));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(confirmationUrl, payment.id)
                        .with(cashierJwt)
                        .contentType("application/json")
                        .content("""
                                {"cashReceived":true,"amountReceived":2500.00,
                                 "receiptReference":"RCPT-2048"}
                                """))
                .andExpect(status().isConflict());

        Payment secondPayment = new Payment();
        secondPayment.patient = patient;
        secondPayment.amount = new java.math.BigDecimal("2500.00");
        secondPayment.currency = "LKR";
        secondPayment.status = Payment.Status.PENDING;
        payments.saveAndFlush(secondPayment);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(confirmationUrl, secondPayment.id)
                        .with(cashierJwt)
                        .contentType("application/json")
                        .content("""
                                {"cashReceived":true,"amountReceived":2500.00,
                                 "receiptReference":"RCPT-2048"}
                                """))
                .andExpect(status().isConflict());

        receptionistProfile.active = false;
        staff.saveAndFlush(receptionistProfile);
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post(confirmationUrl, secondPayment.id)
                        .with(cashierJwt)
                        .contentType("application/json")
                        .content("""
                                {"cashReceived":true,"amountReceived":2500.00,
                                 "receiptReference":"RCPT-2049"}
                                """))
                .andExpect(status().isForbidden());

        org.junit.jupiter.api.Assertions.assertEquals(
                Payment.Status.PENDING,
                payments.findById(secondPayment.id).orElseThrow().status
        );
    }

    @Test
    @Transactional
    void laboratoryStaffCanUploadPdfReportToPrivateStorage() throws Exception {
        User labUser = new User();
        labUser.fullName = "Lab Upload Test";
        labUser.email = "lab-upload-" + UUID.randomUUID() + "@example.test";
        labUser.passwordHash = passwords.encode("SecureTest!2026");
        labUser.role = User.Role.LAB;
        users.saveAndFlush(labUser);

        Staff labProfile = new Staff();
        labProfile.user = labUser;
        labProfile.department = "Laboratory";
        labProfile.active = true;
        staff.saveAndFlush(labProfile);

        User patientUser = new User();
        patientUser.fullName = "Report Upload Patient";
        patientUser.email = "report-patient-" + UUID.randomUUID() + "@example.test";
        patientUser.passwordHash = passwords.encode("SecureTest!2026");
        patientUser.role = User.Role.PATIENT;
        users.saveAndFlush(patientUser);

        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        MedicalReport report = new MedicalReport();
        report.patient = patient;
        report.createdBy = labProfile;
        report.title = "Uploaded test report";
        report.department = MedicalReport.Department.LAB;
        report.status = MedicalReport.Status.DRAFT;
        reports.saveAndFlush(report);

        byte[] pdf = "%PDF-1.4\n%%EOF".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "result.pdf",
                "application/pdf",
                pdf
        );

        MvcResult result = mockMvc.perform(multipart(
                                "/api/report-files/{reportId}/upload",
                                report.id
                        )
                        .file(file)
                        .with(jwt().jwt(builder -> builder
                                .subject(labUser.id.toString())
                                .claim("roles", List.of("LAB")))
                                .authorities(new SimpleGrantedAuthority("ROLE_LAB"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fileSize", is(pdf.length)))
                .andReturn();

        String storedFileName = reports.findById(report.id)
                .orElseThrow()
                .storedFileName;
        Path storedFile = Paths.get("./private-report-files")
                .toAbsolutePath()
                .normalize()
                .resolve(storedFileName);
        org.junit.jupiter.api.Assertions.assertTrue(Files.isRegularFile(storedFile));
        org.junit.jupiter.api.Assertions.assertTrue(
                result.getResponse().getContentAsString().contains("result.pdf")
        );
        Files.deleteIfExists(storedFile);
    }

    @Test
    @Transactional
    void pharmacistCanReadDispensedMedicationHistory() throws Exception {
        User patientUser = testUser(User.Role.PATIENT, "history-patient");
        users.saveAndFlush(patientUser);
        Patient patient = new Patient();
        patient.user = patientUser;
        patient.patientId = "PID-" + UUID.randomUUID();
        patients.saveAndFlush(patient);

        User doctorUser = testUser(User.Role.DOCTOR, "history-doctor");
        users.saveAndFlush(doctorUser);
        Doctor doctor = new Doctor();
        doctor.user = doctorUser;
        doctor.name = "Dr. History Test";
        doctor.active = true;
        doctors.saveAndFlush(doctor);

        User pharmacistUser = testUser(User.Role.PHARMACIST, "history-pharmacist");
        users.saveAndFlush(pharmacistUser);
        Staff pharmacist = new Staff();
        pharmacist.user = pharmacistUser;
        pharmacist.active = true;
        staff.saveAndFlush(pharmacist);

        Medicine medicine = new Medicine();
        medicine.name = "History Test Medicine " + UUID.randomUUID();
        medicine.stockQuantity = 4;
        medicine.reorderLevel = 1;
        medicines.saveAndFlush(medicine);

        Prescription prescription = new Prescription();
        prescription.patient = patient;
        prescription.doctor = doctor;
        prescription.medicines.add(new Prescription.MedicineItem(
                medicine.name,
                "1 tablet",
                "Daily",
                1,
                1,
                null
        ));
        prescriptions.saveAndFlush(prescription);

        DispensingRecord record = new DispensingRecord();
        record.prescription = prescription;
        record.medicine = medicine;
        record.staff = pharmacist;
        record.prescriptionItemIndex = 0;
        record.quantity = 1;
        dispensing.saveAndFlush(record);

        mockMvc.perform(get(
                                "/api/pharmacy/patients/{patientCode}/medication-history",
                                patient.patientId
                        )
                        .with(jwt().jwt(builder -> builder
                                .subject(pharmacistUser.id.toString())
                                .claim("roles", List.of("PHARMACIST")))
                                .authorities(new SimpleGrantedAuthority("ROLE_PHARMACIST"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].patientCode", is(patient.patientId)))
                .andExpect(jsonPath("$[0].patientName", is(patientUser.fullName)))
                .andExpect(jsonPath("$[0].medicineName", is(medicine.name)));
    }

    @Test
    @Transactional
    void administratorCanChangeStaffRole() throws Exception {
        User adminUser = testUser(User.Role.ADMIN, "role-admin");
        users.saveAndFlush(adminUser);
        Staff adminProfile = new Staff();
        adminProfile.user = adminUser;
        adminProfile.active = true;
        staff.saveAndFlush(adminProfile);

        User targetUser = testUser(User.Role.RECEPTIONIST, "role-target");
        users.saveAndFlush(targetUser);
        Staff targetProfile = new Staff();
        targetProfile.user = targetUser;
        targetProfile.active = true;
        staff.saveAndFlush(targetProfile);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/staff/{id}", targetProfile.id)
                        .contentType("application/json")
                        .content("{\"role\":\"LAB\"}")
                        .with(jwt().jwt(builder -> builder
                                .subject(adminUser.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role", is("LAB")));

        org.junit.jupiter.api.Assertions.assertEquals(
                User.Role.LAB,
                users.findById(targetUser.id).orElseThrow().role
        );
    }

    @Test
    @Transactional
    void administratorCanCreateDoctorAndPersistIt() throws Exception {
        User adminUser = testUser(User.Role.ADMIN, "doctor-create-admin");
        users.saveAndFlush(adminUser);
        Staff adminProfile = new Staff();
        adminProfile.user = adminUser;
        adminProfile.active = true;
        staff.saveAndFlush(adminProfile);
        String doctorEmail = "doctor-" + UUID.randomUUID() + "@example.test";

        MvcResult creation = mockMvc.perform(post("/api/admin/doctors")
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Dr. Persisted Test",
                                  "email": "%s",
                                  "phone": "0771234567",
                                  "specialty": "Cardiology",
                                  "department": "OPD",
                                  "room": "Room 12",
                                  "schedule": "09:00 - 13:00",
                                  "availableDays": "Monday, Wednesday",
                                  "consultationFee": 3000,
                                  "active": true
                                }
                                """.formatted(doctorEmail))
                        .with(jwt().jwt(builder -> builder
                                .subject(adminUser.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Dr. Persisted Test")))
                .andExpect(jsonPath("$.generatedPassword").exists())
                .andReturn();

        String generatedPassword = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(creation.getResponse().getContentAsString())
                .get("generatedPassword").asText();

        Doctor persisted = doctors.findAll().stream()
                .filter(doctor -> doctor.name.equals("Dr. Persisted Test"))
                .findFirst()
                .orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals("Cardiology", persisted.specialty);
        org.junit.jupiter.api.Assertions.assertEquals("Room 12", persisted.room);
        org.junit.jupiter.api.Assertions.assertEquals("Monday, Wednesday", persisted.availableDays);
        org.junit.jupiter.api.Assertions.assertNotNull(persisted.user);
        org.junit.jupiter.api.Assertions.assertEquals(User.Role.DOCTOR, persisted.user.role);
        org.junit.jupiter.api.Assertions.assertTrue(Boolean.TRUE.equals(persisted.user.enabled));
        org.junit.jupiter.api.Assertions.assertTrue(
                staff.findByUserId(persisted.user.id).orElseThrow().active
        );
        org.junit.jupiter.api.Assertions.assertTrue(
                passwords.matches(generatedPassword, persisted.user.passwordHash)
        );
        mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"%s"}
                                """.formatted(persisted.user.staffId, generatedPassword)))
                .andExpect(status().isOk());
    }

    @Test
    @Transactional
    void adminGeneratesStaffPasswordThatCanBeChangedAndReset() throws Exception {
        User adminUser = testUser(User.Role.ADMIN, "generated-password-admin");
        users.saveAndFlush(adminUser);
        Staff adminProfile = new Staff();
        adminProfile.user = adminUser;
        adminProfile.active = true;
        staff.saveAndFlush(adminProfile);

        String email = "generated-staff-" + UUID.randomUUID() + "@example.test";
        MvcResult created = mockMvc.perform(post("/api/admin/staff")
                        .contentType("application/json")
                        .content("""
                                {
                                  "fullName": "Generated Staff Test",
                                  "email": "%s",
                                  "phone": "0771234567",
                                  "role": "LAB",
                                  "department": "Laboratory",
                                  "designation": "Technician",
                                  "active": true
                                }
                                """.formatted(email))
                        .with(jwt().jwt(builder -> builder
                                .subject(adminUser.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.generatedPassword").exists())
                .andReturn();

        com.fasterxml.jackson.databind.JsonNode createdJson =
                new com.fasterxml.jackson.databind.ObjectMapper()
                        .readTree(created.getResponse().getContentAsString());
        String staffId = createdJson.get("staffId").asText();
        String initialPassword = createdJson.get("generatedPassword").asText();
        User createdUser = users.findByEmailIgnoreCase(email).orElseThrow();
        org.junit.jupiter.api.Assertions.assertTrue(
                passwords.matches(initialPassword, createdUser.passwordHash)
        );
        org.junit.jupiter.api.Assertions.assertTrue(Boolean.TRUE.equals(createdUser.enabled));
        org.junit.jupiter.api.Assertions.assertTrue(
                staff.findByUserId(createdUser.id).orElseThrow().active
        );

        MvcResult initialLogin = mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"%s"}
                                """.formatted(staffId, initialPassword)))
                .andExpect(status().isOk())
                .andReturn();
        String token = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(initialLogin.getResponse().getContentAsString())
                .get("token").asText();

        mockMvc.perform(post("/api/staff/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"currentPassword":"%s","newPassword":"ChangedSecure!2026"}
                                """.formatted(initialPassword)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"ChangedSecure!2026"}
                                """.formatted(staffId)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"%s"}
                                """.formatted(staffId, initialPassword)))
                .andExpect(status().isUnauthorized());

        Long staffProfileId = staff.findByUserId(createdUser.id).orElseThrow().id;
        MvcResult reset = mockMvc.perform(post(
                                "/api/admin/staff/{id}/reset-password",
                                staffProfileId
                        )
                        .with(jwt().jwt(builder -> builder
                                .subject(adminUser.id.toString())
                                .claim("roles", List.of("ADMIN")))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.generatedPassword").exists())
                .andReturn();
        String resetPassword = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(reset.getResponse().getContentAsString())
                .get("generatedPassword").asText();

        mockMvc.perform(post("/api/auth/staff/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"%s","password":"%s"}
                                """.formatted(staffId, resetPassword)))
                .andExpect(status().isOk());
    }

    private String checkoutHash(
            String merchantId,
            String orderId,
            String amount,
            String currency,
            String merchantSecret
    ) throws NoSuchAlgorithmException {
        return md5Upper(
                merchantId + orderId + amount + currency + md5Upper(merchantSecret)
        );
    }

    private String payHereNotificationHash(
            String merchantId,
            String orderId,
            String amount,
            String currency,
            String statusCode,
            String merchantSecret
    ) throws NoSuchAlgorithmException {
        return md5Upper(
                merchantId + orderId + amount + currency + statusCode
                        + md5Upper(merchantSecret)
        );
    }

    private String md5Upper(String value) throws NoSuchAlgorithmException {
        byte[] digest = MessageDigest.getInstance("MD5")
                .digest(value.getBytes(StandardCharsets.UTF_8));
        StringBuilder result = new StringBuilder(digest.length * 2);
        for (byte item : digest) {
            result.append(String.format(java.util.Locale.ROOT, "%02X", item & 0xff));
        }
        return result.toString();
    }

    private User testUser(User.Role role, String emailPrefix) {
        User user = new User();
        user.fullName = "History Test " + role.name();
        user.email = emailPrefix + "-" + UUID.randomUUID() + "@example.test";
        user.passwordHash = passwords.encode("SecureTest!2026");
        user.role = role;
        return user;
    }
}
