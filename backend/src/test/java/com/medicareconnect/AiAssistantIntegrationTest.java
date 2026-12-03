package com.medicareconnect;

import com.medicareconnect.entity.Appointment;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.AppointmentRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.PatientRepository;
import com.medicareconnect.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AiAssistantIntegrationTest {

    private static final ZoneId CLINIC_ZONE = ZoneId.of("Asia/Colombo");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private PatientRepository patients;

    @Autowired
    private DoctorRepository doctors;

    @Autowired
    private AppointmentRepository appointments;

    @Test
    @Transactional
    void patientInformationUsesOnlyTheAuthenticatedPatientAndReturnsMinimalData()
            throws Exception {
        User owner = createUser(User.Role.PATIENT, "Assistant Owner");
        Patient ownerProfile = createPatient(owner);
        ownerProfile.dateOfBirth = LocalDate.now(CLINIC_ZONE)
                .minusYears(31)
                .minusDays(1);
        ownerProfile.bloodGroup = "O positive";
        ownerProfile.allergies = "Penicillin";
        patients.saveAndFlush(ownerProfile);

        User otherUser = createUser(User.Role.PATIENT, "Other Patient");
        Patient otherProfile = createPatient(otherUser);

        mockMvc.perform(get("/api/assistant/patient-info")
                        .with(patientJwt(owner))
                        .param("patientId", otherProfile.patientId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Assistant Owner")))
                .andExpect(jsonPath("$.age", is(31)))
                .andExpect(jsonPath("$.bloodGroup", is("O positive")))
                .andExpect(jsonPath("$.allergies", is("Penicillin")))
                .andExpect(jsonPath("$.patientId").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.phone").doesNotExist());
    }

    @Test
    @Transactional
    void patientInformationHandlesMissingFieldsAndRejectsOtherRoles()
            throws Exception {
        User patientUser = createUser(User.Role.PATIENT, "Assistant Incomplete");
        createPatient(patientUser);

        mockMvc.perform(get("/api/assistant/patient-info")
                        .with(patientJwt(patientUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Assistant Incomplete")))
                .andExpect(jsonPath("$.age").doesNotExist())
                .andExpect(jsonPath("$.bloodGroup").doesNotExist())
                .andExpect(jsonPath("$.allergies").doesNotExist());

        mockMvc.perform(get("/api/assistant/patient-info"))
                .andExpect(status().isUnauthorized());

        User staffUser = createUser(User.Role.RECEPTIONIST, "Assistant Staff");
        mockMvc.perform(get("/api/assistant/patient-info")
                        .with(jwt().jwt(builder -> builder
                                        .subject(staffUser.id.toString())
                                        .claim("roles", List.of("RECEPTIONIST")))
                                .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"))))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    void availabilityUsesConfiguredHoursAndExcludesBookedButReopensCancelledSlots()
            throws Exception {
        User patientUser = createUser(User.Role.PATIENT, "Availability Patient");
        Patient patient = createPatient(patientUser);

        Doctor doctor = createDoctor(
                "Dr. Assistant Availability Test",
                "Mon-Fri: 09:00 - 11:00",
                "Family Medicine"
        );
        LocalDate date = nextWeekday();

        saveAppointment(patient, doctor, date.atTime(9, 30), Appointment.Status.BOOKED);
        saveAppointment(patient, doctor, date.atTime(10, 0), Appointment.Status.CANCELLED);

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", date.toString())
                        .param("doctorName", "Dr. Assistant Availability Test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doctors", hasSize(1)))
                .andExpect(jsonPath("$.doctors[0].doctorName",
                        is("Dr. Assistant Availability Test")))
                .andExpect(jsonPath("$.doctors[0].specialty",
                        is("Family Medicine")))
                .andExpect(jsonPath("$.doctors[0].scheduleConfigured", is(true)))
                .andExpect(jsonPath("$.doctors[0].dates[0].timeSlots",
                        contains("09:00", "10:00", "10:30")))
                .andExpect(jsonPath("$.doctors[0].schedule").doesNotExist())
                .andExpect(jsonPath("$.doctors[0].room").doesNotExist());
    }

    @Test
    @Transactional
    void missingScheduleIsReportedInsteadOfUsingTheBookingFallbackSchedule()
            throws Exception {
        Doctor doctor = createDoctor(
                "Assistant Unconfigured Doctor",
                null,
                "Cardiology"
        );

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", nextWeekday().toString())
                        .param("doctorName", "Unconfigured Doctor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doctors", hasSize(1)))
                .andExpect(jsonPath("$.doctors[0].scheduleConfigured", is(false)))
                .andExpect(jsonPath("$.doctors[0].dates[0].timeSlots", hasSize(0)));
    }

    @Test
    @Transactional
    void fullyBookedDoctorHasNoAvailableSlots()
            throws Exception {
        User patientUser = createUser(User.Role.PATIENT, "Full Schedule Patient");
        Patient patient = createPatient(patientUser);
        Doctor doctor = createDoctor(
                "Assistant Fully Booked Doctor",
                "Mon-Fri: 09:00-09:30",
                "General Medicine"
        );
        LocalDate date = nextWeekday();
        saveAppointment(patient, doctor, date.atTime(9, 0), Appointment.Status.BOOKED);

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", date.toString())
                        .param("doctorName", "Fully Booked Doctor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doctors[0].dates[0].timeSlots", hasSize(0)));
    }

    @Test
    @Transactional
    void ambiguousDoctorNamesReturnClarificationCandidates()
            throws Exception {
        createDoctor("Dr. Shared Assistant Name", "Mon-Fri: 09:00-10:00", "Cardiology");
        createDoctor("Dr. Shared Assistant Name", "Mon-Fri: 10:00-11:00", "Neurology");

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", nextWeekday().toString())
                        .param("doctorName", "Shared Assistant Name"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ambiguous", is(true)))
                .andExpect(jsonPath("$.matchingDoctors", hasSize(2)))
                .andExpect(jsonPath("$.doctors", hasSize(0)));
    }

    @Test
    void availabilityRejectsPastDatesAndRangesLongerThanOneWeek()
            throws Exception {
        LocalDate yesterday = LocalDate.now(CLINIC_ZONE).minusDays(1);
        LocalDate today = LocalDate.now(CLINIC_ZONE);

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", yesterday.toString()))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/assistant/availability")
                        .param("startDate", today.toString())
                        .param("days", "8"))
                .andExpect(status().isBadRequest());
    }

    private User createUser(User.Role role, String name) {
        User user = new User();
        user.fullName = name;
        user.email = name.toLowerCase().replace(" ", "-") + "-" +
                UUID.randomUUID() + "@example.test";
        user.passwordHash = "not-used-by-this-test";
        user.role = role;
        return users.saveAndFlush(user);
    }

    private Patient createPatient(User user) {
        Patient patient = new Patient();
        patient.user = user;
        patient.patientId = "PID-" + UUID.randomUUID();
        return patients.saveAndFlush(patient);
    }

    private Doctor createDoctor(String name, String schedule, String specialty) {
        Doctor doctor = new Doctor();
        doctor.name = name;
        doctor.schedule = schedule;
        doctor.specialty = specialty;
        doctor.department = specialty;
        doctor.room = "Private room";
        doctor.active = true;
        return doctors.saveAndFlush(doctor);
    }

    private void saveAppointment(
            Patient patient,
            Doctor doctor,
            LocalDateTime appointmentTime,
            Appointment.Status status
    ) {
        Appointment appointment = new Appointment();
        appointment.patient = patient;
        appointment.doctor = doctor;
        appointment.appointmentTime = appointmentTime;
        appointment.service = "Consultation";
        appointment.status = status;
        appointments.saveAndFlush(appointment);
    }

    private LocalDate nextWeekday() {
        LocalDate date = LocalDate.now(CLINIC_ZONE).plusDays(1);
        while (date.getDayOfWeek() == DayOfWeek.SATURDAY ||
                date.getDayOfWeek() == DayOfWeek.SUNDAY) {
            date = date.plusDays(1);
        }
        return date;
    }

    private org.springframework.test.web.servlet.request.RequestPostProcessor patientJwt(
            User user
    ) {
        return jwt().jwt(builder -> builder
                        .subject(user.id.toString())
                        .claim("roles", List.of("PATIENT")))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
    }
}
