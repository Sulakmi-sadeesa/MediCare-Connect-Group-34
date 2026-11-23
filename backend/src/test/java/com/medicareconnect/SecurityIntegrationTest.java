package com.medicareconnect;

import com.medicareconnect.entity.MedicalReport;
import com.medicareconnect.entity.DispensingRecord;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Medicine;
import com.medicareconnect.entity.Patient;
import com.medicareconnect.entity.Prescription;
import com.medicareconnect.entity.Staff;
import com.medicareconnect.entity.User;
import com.medicareconnect.repository.DispensingRecordRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.MedicineRepository;
import com.medicareconnect.repository.MedicalReportRepository;
import com.medicareconnect.repository.PatientRepository;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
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

    @Test
    void publicHealthAndAiEndpointsAreAccessible() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/ai/chat")
                        .contentType("application/json")
                        .content("{\"message\":\"What are the clinic hours?\"}"))
                .andExpect(status().isOk());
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
                .andReturn();

        String token = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(login.getResponse().getContentAsString())
                .get("token")
                .asText();

        String profileUpdate = """
                {"phone":"+94771112222","gender":"Female",
                 "address":"Updated address","dateOfBirth":"1990-05-12",
                 "bloodGroup":"A+","allergies":"None"}
                """;

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/patients/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content(profileUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.address", is("Updated address")));

        mockMvc.perform(get("/api/patients/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone", is("+94771112222")))
                .andExpect(jsonPath("$.bloodGroup", is("A+")))
                .andExpect(jsonPath("$.allergies", is("None")));

        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"+94771112222","password":"SecureTest!2026"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role", is("PATIENT")));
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

    private User testUser(User.Role role, String emailPrefix) {
        User user = new User();
        user.fullName = "History Test " + role.name();
        user.email = emailPrefix + "-" + UUID.randomUUID() + "@example.test";
        user.passwordHash = passwords.encode("SecureTest!2026");
        user.role = role;
        return user;
    }
}
