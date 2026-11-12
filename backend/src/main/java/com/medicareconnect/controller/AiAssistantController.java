// MediAI Assistant Controller: provides 24/7 intelligent patient and visitor healthcare guidance, doctor schedules, test prep instructions, and personalized appointment/prescription/report queries.

package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/ai")
public class AiAssistantController {

    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final PrescriptionRepository prescriptions;
    private final MedicalReportRepository reports;

    public AiAssistantController(
            DoctorRepository doctors,
            PatientRepository patients,
            AppointmentRepository appointments,
            PrescriptionRepository prescriptions,
            MedicalReportRepository reports
    ) {
        this.doctors = doctors;
        this.patients = patients;
        this.appointments = appointments;
        this.prescriptions = prescriptions;
        this.reports = reports;
    }

    public record ChatRequest(
            String message,
            String sessionId
    ) {}

    public record ChatResponse(
            String reply,
            String category,
            List<String> suggestions
    ) {}

    @PostMapping("/chat")
    @Transactional(readOnly = true)
    public ResponseEntity<ChatResponse> chat(
            @RequestBody ChatRequest request,
            Authentication authentication
    ) {
        String msg = (request != null && request.message() != null) ? request.message().trim() : "";
        if (msg.isEmpty()) {
            return ResponseEntity.ok(new ChatResponse(
                    "Hello! I am MediAI, your Wadduwa Clinic Smart Assistant. How can I help you today?",
                    "GREETING",
                    List.of("View Doctors", "Check Appointments", "Lab Test Guidelines", "Clinic Services")
            ));
        }

        String lower = msg.toLowerCase(Locale.ROOT);

        // Check if user is an authenticated patient
        Patient patient = null;
        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
            try {
                Long userId = Long.valueOf(jwt.getSubject());
                patient = patients.findByUserId(userId).orElse(null);
            } catch (Exception ignored) {}
        }

        // 1. Personalized inquiries for logged-in patients
        if (patient != null) {
            if (lower.contains("my appointment") || lower.contains("appointment") && (lower.contains("next") || lower.contains("when") || lower.contains("status"))) {
                List<Appointment> appts = appointments.findByPatientUserIdOrderByAppointmentTimeDesc(patient.user.id);
                Optional<Appointment> next = appts.stream()
                        .filter(a -> a.status == Appointment.Status.BOOKED || a.status == Appointment.Status.CONFIRMED)
                        .findFirst();

                if (next.isPresent()) {
                    Appointment a = next.get();
                    String timeStr = a.appointmentTime.format(DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy 'at' hh:mm a"));
                    String reply = String.format(
                            "You have an upcoming appointment with %s (%s) on %s in %s. Your Channel Number is %02d.",
                            a.doctor.name, a.doctor.specialty, timeStr, a.doctor.room, a.channelNumber != null ? a.channelNumber : 1
                    );
                    return ResponseEntity.ok(new ChatResponse(reply, "APPOINTMENT", List.of("Channel Status", "My Prescriptions", "My Reports")));
                } else if (!appts.isEmpty()) {
                    Appointment last = appts.get(0);
                    return ResponseEntity.ok(new ChatResponse(
                            "You have no upcoming pending appointments. Your last recorded appointment was on " +
                                    last.appointmentTime.format(DateTimeFormatter.ofPattern("d MMM yyyy")) + " with " + last.doctor.name + ".",
                            "APPOINTMENT",
                            List.of("Book New Appointment", "View All Appointments", "Contact Reception")
                    ));
                }
            }

            if (lower.contains("channel") || lower.contains("queue") || lower.contains("token")) {
                List<Appointment> appts = appointments.findByPatientUserIdOrderByAppointmentTimeDesc(patient.user.id);
                Optional<Appointment> activeAppt = appts.stream()
                        .filter(a -> a.status == Appointment.Status.BOOKED || a.status == Appointment.Status.CONFIRMED)
                        .findFirst();

                if (activeAppt.isPresent()) {
                    int chan = activeAppt.get().channelNumber != null ? activeAppt.get().channelNumber : 1;
                    int now = Math.max(1, chan > 2 ? chan - 2 : 1);
                    return ResponseEntity.ok(new ChatResponse(
                            String.format("For your appointment with %s: Your channel number is %02d. Currently calling number is %02d at %s.",
                                    activeAppt.get().doctor.name, chan, now, activeAppt.get().doctor.room),
                            "QUEUE",
                            List.of("View Channel Page", "Doctor Details", "Contact Clinic")
                    ));
                }
            }

            if (lower.contains("medicine") || lower.contains("prescription") || lower.contains("drugs") || lower.contains("dosage")) {
                List<Prescription> presList = prescriptions.findByPatientUserIdOrderByCreatedAtDesc(patient.user.id);
                if (!presList.isEmpty()) {
                    Prescription latest = presList.get(0);
                    StringBuilder sb = new StringBuilder();
                    sb.append("Your latest prescription was issued by ").append(latest.doctor.name).append(" on ")
                            .append(latest.createdAt.format(DateTimeFormatter.ofPattern("d MMM yyyy"))).append(":\n");
                    for (Prescription.MedicineItem m : latest.medicines) {
                        sb.append("• ").append(m.medicineName).append(" - ").append(m.dosage).append(" (").append(m.frequency).append(" for ").append(m.durationDays).append(" days)\n");
                    }
                    if (latest.instructions != null && !latest.instructions.isBlank()) {
                        sb.append("Doctor instructions: ").append(latest.instructions);
                    }
                    return ResponseEntity.ok(new ChatResponse(sb.toString(), "PRESCRIPTION", List.of("View All Prescriptions", "Pharmacy Hours", "My Reports")));
                }
            }

            if (lower.contains("report") || lower.contains("test result") || lower.contains("lab result") || lower.contains("xray") || lower.contains("scan")) {
                List<MedicalReport> repList = reports.findByPatientUserIdOrderByCreatedAtDesc(patient.user.id);
                if (!repList.isEmpty()) {
                    StringBuilder sb = new StringBuilder("Here are your recent medical reports on file:\n");
                    for (MedicalReport r : repList) {
                        sb.append("• ").append(r.title).append(" [").append(r.department != null ? r.department.name() : "GENERAL")
                                .append("] - Status: ").append(r.status.name()).append("\n");
                    }
                    sb.append("You can download the full reports from your Medical Reports page.");
                    return ResponseEntity.ok(new ChatResponse(sb.toString(), "REPORTS", List.of("Go to Medical Reports", "Consultation Notes", "My Appointments")));
                }
            }
        }

        // 2. Doctor Information
        if (lower.contains("doctor") || lower.contains("physician") || lower.contains("cardiologist") || lower.contains("specialist")) {
            List<Doctor> docList = doctors.findByActiveTrue();
            StringBuilder sb = new StringBuilder("Here are the specialist doctors currently available at Wadduwa Clinic:\n");
            for (Doctor d : docList) {
                sb.append("• ").append(d.name).append(" (").append(d.specialty).append(") - ").append(d.room)
                        .append(" | ").append(d.schedule != null ? d.schedule : "Mon-Fri")
                        .append(" (Fee: LKR ").append(d.consultationFee).append(")\n");
            }
            sb.append("\nYou can book an appointment with any doctor directly from the Appointments section.");
            return ResponseEntity.ok(new ChatResponse(
                    sb.toString(),
                    "DOCTORS",
                    List.of("Book Appointment", "Cardiologist Schedule", "General Physicians", "Consultation Fees")
            ));
        }

        // 3. Laboratory Services & Test Preparation Guidelines
        if (lower.contains("lab") || lower.contains("blood test") || lower.contains("fasting") || lower.contains("fbc") || lower.contains("lipid") || lower.contains("sugar") || lower.contains("glucose")) {
            String guidelines = """
                    Wadduwa Clinic Laboratory Services & Test Preparation Guidelines:
                    • Fasting Blood Sugar (FBS): Fast for 8-10 hours overnight before sample collection. Plain water is permitted.
                    • Lipid Profile: Fast for 10-12 hours overnight. Avoid heavy fatty meals the previous evening.
                    • Full Blood Count (FBC): No fasting required.
                    • Liver & Renal Function Tests (LFT/RFT): Standard morning collection; light hydration recommended.
                    • Urine Full Report (UFR): Clean-catch midstream morning sample preferred.
                    
                    Laboratory opening hours: Monday - Sunday, 6:30 AM - 8:00 PM. Reports are usually ready within 2-4 hours.
                    """;
            return ResponseEntity.ok(new ChatResponse(guidelines, "LABORATORY", List.of("View Doctors", "Scan Guidelines", "Clinic Contact")));
        }

        // 4. X-Ray and Ultrasound Scan Guidelines
        if (lower.contains("scan") || lower.contains("x-ray") || lower.contains("xray") || lower.contains("ultrasound") || lower.contains("imaging")) {
            String guidelines = """
                    Diagnostic Imaging Department (X-Ray & Ultrasound):
                    • Digital X-Ray: No special fasting required. Remove metallic jewelry and wear comfortable clothing.
                    • Abdominal Ultrasound: Fast for 6-8 hours prior to scan to reduce bowel gas.
                    • Pelvic / Obstetric Ultrasound: Drink 4-5 glasses of water 1 hour before the scan without emptying your bladder.
                    
                    Diagnostic imaging operates Monday to Saturday from 8:00 AM to 6:00 PM.
                    """;
            return ResponseEntity.ok(new ChatResponse(guidelines, "DIAGNOSTICS", List.of("Book Appointment", "Lab Guidelines", "Pharmacy")));
        }

        // 5. Pharmacy Information
        if (lower.contains("pharmacy") || lower.contains("dispense") || lower.contains("drug store")) {
            String pharmacyInfo = """
                    Wadduwa Clinic In-House Pharmacy:
                    • Fully stocked with essential antibiotics, cardiac medications, analgesics, diabetes management drugs, and vitamins.
                    • Open daily from 7:00 AM to 10:00 PM.
                    • Prescriptions issued by clinic doctors are electronically transmitted to the pharmacy for rapid dispensing.
                    """;
            return ResponseEntity.ok(new ChatResponse(pharmacyInfo, "PHARMACY", List.of("Doctor Information", "Payment Methods", "Operating Hours")));
        }

        // 6. Clinic General Information, Hours, Location
        if (lower.contains("hours") || lower.contains("time") || lower.contains("location") || lower.contains("address") || lower.contains("contact") || lower.contains("phone") || lower.contains("emergency")) {
            String contactInfo = """
                    Wadduwa Clinic (Pvt) Ltd:
                    • Address: 142 Galle Road, Wadduwa, Western Province, Sri Lanka.
                    • General Inquiries: +94 38 223 4567 / +94 38 223 4568
                    • 24/7 Emergency Care Helpline: +94 77 123 4567
                    • Email: info@wadduwaclinic.lk
                    • OPD Hours: 7:00 AM - 10:00 PM Daily
                    • Emergency Unit: Open 24 Hours
                    """;
            return ResponseEntity.ok(new ChatResponse(contactInfo, "CONTACT", List.of("Book Appointment", "Find Doctors", "Laboratory")));
        }

        // 7. Booking / Payments Instructions
        if (lower.contains("book") || lower.contains("reserve") || lower.contains("pay") || lower.contains("fee") || lower.contains("price") || lower.contains("cost")) {
            String bookingInfo = """
                    Appointment Booking & Payment Process:
                    1. Navigate to 'Book Appointment' or consult reception.
                    2. Select your preferred doctor and date.
                    3. A unique Channel Number is automatically reserved for your session.
                    4. Consultation fees range from LKR 2,000 to LKR 3,000 depending on specialization.
                    5. Payments can be settled via Visa/MasterCard or directly at the reception counter.
                    6. An official printable receipt is generated for all verified transactions.
                    """;
            return ResponseEntity.ok(new ChatResponse(bookingInfo, "BOOKING", List.of("View Doctors", "My Appointments", "Channel Status")));
        }

        // Default intelligent fallback
        String fallback = """
                Hello! I am MediAI, your Wadduwa Clinic Smart Assistant.
                I can assist you with:
                • Finding doctor schedules and consultation fees
                • Booking and checking your appointment channel numbers
                • Laboratory and Ultrasound test preparation instructions
                • Pharmacy services and operating hours
                • Clinic contact and emergency information
                
                Please feel free to ask your question!
                """;
        return ResponseEntity.ok(new ChatResponse(
                fallback,
                "GENERAL",
                List.of("View Doctors", "Appointment Booking", "Lab Test Guidelines", "Contact Information")
        ));
    }
}
