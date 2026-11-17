// Comprehensive Data Initializer for Wadduwa Clinic Smart Healthcare Management System.
// Automatically seeds initial clinic roles (Admin, Receptionist, Doctors, Pharmacist, Lab, X-Ray, Scan),
// demo patient (PID-1001), pharmacy medicines inventory, and sample appointments/records.

package com.medicareconnect.config;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Component
@Order(1)
@Profile("dev")
public class DataInitializer implements ApplicationRunner {

    private final UserRepository users;
    private final StaffRepository staff;
    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final PatientQrRepository qrCodes;
    private final MedicineRepository medicines;
    private final AppointmentRepository appointments;
    private final PrescriptionRepository prescriptions;
    private final MedicalReportRepository reports;
    private final PaymentRepository payments;
    private final PasswordEncoder encoder;
    private String demoPassword;

    public DataInitializer(
            UserRepository users,
            StaffRepository staff,
            DoctorRepository doctors,
            PatientRepository patients,
            PatientQrRepository qrCodes,
            MedicineRepository medicines,
            AppointmentRepository appointments,
            PrescriptionRepository prescriptions,
            MedicalReportRepository reports,
            PaymentRepository payments,
            PasswordEncoder encoder
    ) {
        this.users = users;
        this.staff = staff;
        this.doctors = doctors;
        this.patients = patients;
        this.qrCodes = qrCodes;
        this.medicines = medicines;
        this.appointments = appointments;
        this.prescriptions = prescriptions;
        this.reports = reports;
        this.payments = payments;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        demoPassword = System.getenv("DEMO_PASSWORD");

        if (demoPassword == null || demoPassword.length() < 12) {
            System.out.println(
                    "Demo data seeding skipped: configure DEMO_PASSWORD " +
                    "(minimum 12 characters) in the dev profile."
            );
            return;
        }

        seedStaffUsers();
        seedDoctors();
        seedPharmacyInventory();
        seedDemoPatientAndRecords();
    }

    private void seedStaffUsers() {
        createStaffUser("reception@medicare.com", "REC001", demoPassword, "Nimali Perera", User.Role.RECEPTIONIST, "Reception", "Chief Receptionist", "+94 38 223 4561");
        createStaffUser("pharmacist@medicare.com", "PHARM001", demoPassword, "Saman Wickramasinghe", User.Role.PHARMACIST, "Pharmacy", "Chief Pharmacist", "+94 38 223 4562");
        createStaffUser("lab@medicare.com", "LAB001", demoPassword, "Kasun Jayasuriya", User.Role.LAB, "Laboratory", "Senior Medical Lab Technologist", "+94 38 223 4563");
        createStaffUser("xray@medicare.com", "XRAY001", demoPassword, "Dhammika Bandara", User.Role.XRAY, "X-Ray", "Radiographer", "+94 38 223 4564");
        createStaffUser("scan@medicare.com", "SCAN001", demoPassword, "Anura Senarath", User.Role.SCAN, "Scan", "Sonographer", "+94 38 223 4565");
    }

    private void createStaffUser(String email, String staffId, String rawPassword, String name, User.Role role, String dept, String designation, String phone) {
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            return;
        }

        User user = new User();
        user.fullName = name;
        user.email = email.toLowerCase();
        user.staffId = staffId;
        user.phone = phone;
        user.passwordHash = encoder.encode(rawPassword);
        user.role = role;
        users.save(user);

        Staff s = new Staff();
        s.user = user;
        s.department = dept;
        s.designation = designation;
        s.active = true;
        staff.save(s);
    }

    private void seedDoctors() {
        createDoctorWithUser("ayesha@medicare.com", "DOC001", demoPassword, "Dr. Ayesha Fernando", "Cardiologist", "Cardiology", "Room 04", "Mon - Fri: 09:00 - 12:00", new BigDecimal("3000.00"));
        createDoctorWithUser("nimesha@medicare.com", "DOC002", demoPassword, "Dr. Nimesha Perera", "General Physician", "General Medicine", "Room 02", "Mon - Sat: 09:00 - 13:00", new BigDecimal("2000.00"));
        createDoctorWithUser("chamara@medicare.com", "DOC003", demoPassword, "Dr. Chamara Silva", "General Physician", "General Medicine", "Room 03", "Mon - Fri: 16:00 - 20:00", new BigDecimal("2000.00"));
        createDoctorWithUser("ruwan@medicare.com", "DOC004", demoPassword, "Dr. Ruwan Senanayake", "Dental Surgeon", "Dental Care", "Room 05", "Tue - Sat: 10:00 - 15:00", new BigDecimal("2500.00"));
        createDoctorWithUser("isuri@medicare.com", "DOC005", demoPassword, "Dr. Isuri Jayawardena", "Pathologist", "Laboratory", "Laboratory", "Mon - Fri: 08:00 - 14:00", new BigDecimal("2500.00"));
        createDoctorWithUser("malithi@medicare.com", "DOC006", demoPassword, "Dr. Malithi De Silva", "Paediatrician", "Paediatrics", "Room 06", "Mon - Thu: 14:00 - 18:00", new BigDecimal("2500.00"));
    }

    private void createDoctorWithUser(String email, String staffId, String rawPassword, String name, String specialty, String dept, String room, String schedule, BigDecimal fee) {
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            user = new User();
            user.fullName = name;
            user.email = email.toLowerCase();
            user.staffId = staffId;
            user.phone = "+94 38 223 4570";
            user.passwordHash = encoder.encode(rawPassword);
            user.role = User.Role.DOCTOR;
            users.save(user);

            Staff s = new Staff();
            s.user = user;
            s.department = dept;
            s.designation = specialty;
            s.active = true;
            staff.save(s);
        }

        if (doctors.findByUserId(user.id).isEmpty()) {
            Doctor d = new Doctor();
            d.user = user;
            d.name = name;
            d.specialty = specialty;
            d.department = dept;
            d.room = room;
            d.schedule = schedule;
            d.availableDays = "Monday, Tuesday, Wednesday, Thursday, Friday";
            d.consultationFee = fee;
            d.active = true;
            doctors.save(d);
        }
    }

    private void seedPharmacyInventory() {
        addMedicineIfMissing("Amoxicillin 500mg", 150, 25);
        addMedicineIfMissing("Paracetamol 500mg", 600, 100);
        addMedicineIfMissing("Vitamin D3 1000IU", 250, 30);
        addMedicineIfMissing("Metformin 500mg", 400, 50);
        addMedicineIfMissing("Omeprazole 20mg", 200, 40);
        addMedicineIfMissing("Atorvastatin 20mg", 180, 30);
        addMedicineIfMissing("Cetirizine 10mg", 300, 50);
        addMedicineIfMissing("Azithromycin 500mg", 90, 20);
        addMedicineIfMissing("Losartan 50mg", 160, 30);
        addMedicineIfMissing("Salbutamol Inhaler", 50, 15);
    }

    private void addMedicineIfMissing(String name, int qty, int reorder) {
        String normalized = name.trim().replaceAll("\\s+", " ").toLowerCase();
        if (medicines.findByNormalizedName(normalized).isEmpty()) {
            Medicine m = new Medicine();
            m.name = name;
            m.normalizedName = normalized;
            m.stockQuantity = qty;
            m.reorderLevel = reorder;
            m.active = true;
            medicines.save(m);
        }
    }

    private void seedDemoPatientAndRecords() {
        String patientEmail = "patient@medicare.com";
        User user = users.findByEmailIgnoreCase(patientEmail).orElse(null);

        if (user == null) {
            user = new User();
            user.fullName = "John Perera";
            user.email = patientEmail;
            user.phone = "+94 77 987 6543";
            user.passwordHash = encoder.encode(demoPassword);
            user.role = User.Role.PATIENT;
            users.save(user);

            Patient patient = new Patient();
            patient.user = user;
            patient.patientId = "PID-1001";
            patient.dateOfBirth = LocalDate.of(1988, 6, 14);
            patient.gender = "Male";
            patient.address = "12 Beach Road, Wadduwa";
            patient.bloodGroup = "O+";
            patient.allergies = "Penicillin";
            patients.save(patient);

            // Seed QR code only if the patient has no QR record
            if (qrCodes.findByPatientId(patient.id).isEmpty()) {
                PatientQr qr = new PatientQr();
                qr.patient = patient;
                qr.qrToken = UUID.randomUUID().toString();
                qrCodes.save(qr);
}

            // Sample Appointment
            Doctor doctor = doctors.findBySpecialtyIgnoreCase("Cardiologist").stream().findFirst().orElse(null);
            if (doctor != null) {
                Appointment appt = new Appointment();
                appt.patient = patient;
                appt.doctor = doctor;
                appt.appointmentTime = LocalDateTime.now().plusDays(2).withHour(10).withMinute(0);
                appt.service = "Cardiology Consultation";
                appt.channelNumber = 14;
                appt.status = Appointment.Status.CONFIRMED;
                appt.notes = "Routine cardiovascular checkup";
                appointments.save(appt);

                // Sample Payment
                Payment p = new Payment();
                p.patient = patient;
                p.appointment = appt;
                p.amount = new BigDecimal("3000.00");
                p.currency = "LKR";
                p.status = Payment.Status.PAID;
                p.transactionReference = "TXN-WAD-99238";
                p.paidAt = LocalDateTime.now();
                payments.save(p);

                // Sample Prescription
                Prescription pres = new Prescription();
                pres.patient = patient;
                pres.doctor = doctor;
                pres.instructions = "Take 1 tablet daily after breakfast. Stay well hydrated.";
                pres.createdAt = LocalDateTime.now().minusDays(5);
                pres.medicines.add(new Prescription.MedicineItem("Vitamin D3 1000IU", "1000 IU", "Once Daily", 30, 30, "After breakfast"));
                pres.medicines.add(new Prescription.MedicineItem("Paracetamol 500mg", "500 mg", "Every 8 hours as needed", 5, 15, "For headache or pain"));
                prescriptions.save(pres);

                // Sample Reports
                MedicalReport r1 = new MedicalReport();
                r1.patient = patient;
                r1.title = "Lipid Profile Test";
                r1.summary = "Total Cholesterol: 185 mg/dL (Normal: < 200)\nHDL Cholesterol: 52 mg/dL (Normal: > 40)\nLDL Cholesterol: 108 mg/dL (Optimal: < 100)\nTriglycerides: 125 mg/dL (Normal: < 150)\nOverall Impression: Desirable lipid profile.";
                r1.department = MedicalReport.Department.LAB;
                r1.status = MedicalReport.Status.COMPLETED;
                r1.createdAt = LocalDateTime.now().minusDays(10);
                r1.completedAt = LocalDateTime.now().minusDays(10);
                reports.save(r1);

                MedicalReport r2 = new MedicalReport();
                r2.patient = patient;
                r2.title = "Chest X-Ray PA View";
                r2.summary = "Lungs are clear with normal vascularity. Heart size and contour are within normal physiological limits. No active pulmonary infiltration or effusion seen.";
                r2.department = MedicalReport.Department.XRAY;
                r2.status = MedicalReport.Status.COMPLETED;
                r2.createdAt = LocalDateTime.now().minusDays(20);
                r2.completedAt = LocalDateTime.now().minusDays(20);
                reports.save(r2);
            }
        }
    }
}
