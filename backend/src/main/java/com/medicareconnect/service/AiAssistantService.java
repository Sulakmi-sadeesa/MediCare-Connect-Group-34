package com.medicareconnect.service;

import com.medicareconnect.entity.Appointment;
import com.medicareconnect.entity.Doctor;
import com.medicareconnect.entity.Patient;
import com.medicareconnect.repository.AppointmentRepository;
import com.medicareconnect.repository.DoctorRepository;
import com.medicareconnect.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Period;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class AiAssistantService {

    private static final int MAX_AVAILABILITY_DAYS = 7;
    private static final DateTimeFormatter SLOT_FORMAT =
            DateTimeFormatter.ofPattern("HH:mm");

    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final ZoneId clinicZone;

    public AiAssistantService(
            PatientRepository patients,
            DoctorRepository doctors,
            AppointmentRepository appointments,
            @Value("${app.clinic.time-zone:Asia/Colombo}") String clinicTimeZone
    ) {
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.clinicZone = ZoneId.of(clinicTimeZone);
    }

    public record PatientInformation(
            String name,
            Integer age,
            String bloodGroup,
            String allergies
    ) {}

    public record DateSlots(
            LocalDate date,
            List<String> timeSlots
    ) {}

    public record DoctorAvailabilityInformation(
            String doctorName,
            String specialty,
            String department,
            boolean scheduleConfigured,
            List<DateSlots> dates
    ) {}

    public record AvailabilityResult(
            LocalDate startDate,
            int days,
            boolean ambiguous,
            List<String> matchingDoctors,
            List<DoctorAvailabilityInformation> doctors
    ) {}

    @Transactional(readOnly = true)
    public PatientInformation patientInformation(Long authenticatedUserId) {
        Patient patient = patients.findByUserId(authenticatedUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Patient account required"
                ));

        LocalDate today = LocalDate.now(clinicZone);
        Integer age = null;
        if (patient.dateOfBirth != null) {
            int calculatedAge = Period.between(patient.dateOfBirth, today).getYears();
            if (calculatedAge >= 0) {
                age = calculatedAge;
            }
        }

        return new PatientInformation(
                patient.user.fullName,
                age,
                nonBlank(patient.bloodGroup),
                nonBlank(patient.allergies)
        );
    }

    @Transactional(readOnly = true)
    public AvailabilityResult availability(
            LocalDate startDate,
            int days,
            String requestedDoctorName
    ) {
        LocalDate today = LocalDate.now(clinicZone);
        if (startDate == null || startDate.isBefore(today)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Availability date must be today or later"
            );
        }
        if (days < 1 || days > MAX_AVAILABILITY_DAYS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Availability can be checked for 1 to 7 days"
            );
        }

        List<Doctor> activeDoctors = doctors.findByActiveTrue();
        String doctorName = normalizeDoctorName(requestedDoctorName);
        List<Doctor> selectedDoctors = selectDoctors(activeDoctors, doctorName);

        if (doctorName != null && selectedDoctors.size() > 1) {
            return new AvailabilityResult(
                    startDate,
                    days,
                    true,
                    selectedDoctors.stream()
                            .map(AiAssistantService::doctorLabel)
                            .toList(),
                    List.of()
            );
        }

        if (selectedDoctors.isEmpty()) {
            return new AvailabilityResult(
                    startDate,
                    days,
                    false,
                    List.of(),
                    List.of()
            );
        }

        LocalDateTime rangeStart = startDate.atStartOfDay();
        LocalDateTime rangeEnd = startDate.plusDays(days).atStartOfDay();
        List<Long> doctorIds = selectedDoctors.stream()
                .map(doctor -> doctor.id)
                .toList();

        Map<Long, Map<LocalDate, Set<LocalTime>>> bookedTimes =
                new HashMap<>();
        for (Appointment appointment : appointments
                .findByDoctorIdInAndAppointmentTimeGreaterThanEqualAndAppointmentTimeLessThan(
                        doctorIds,
                        rangeStart,
                        rangeEnd
                )) {
            if (appointment.status == Appointment.Status.CANCELLED) {
                continue;
            }
            bookedTimes
                    .computeIfAbsent(appointment.doctor.id, ignored -> new HashMap<>())
                    .computeIfAbsent(
                            appointment.appointmentTime.toLocalDate(),
                            ignored -> new java.util.HashSet<>()
                    )
                    .add(appointment.appointmentTime.toLocalTime());
        }

        LocalTime clinicNow = LocalTime.now(clinicZone);
        List<DoctorAvailabilityInformation> results = selectedDoctors.stream()
                .map(doctor -> {
                    boolean scheduleConfigured =
                            DoctorAvailability.hasExplicitSchedule(doctor);
                    List<DateSlots> dates = new ArrayList<>();

                    for (int offset = 0; offset < days; offset++) {
                        LocalDate date = startDate.plusDays(offset);
                        Set<LocalTime> bookedOnDate = bookedTimes
                                .getOrDefault(doctor.id, Map.of())
                                .getOrDefault(date, Set.of());

                        List<String> slots = DoctorAvailability
                                .configuredAvailableSlots(
                                        doctor,
                                        date,
                                        bookedOnDate,
                                        today,
                                        clinicNow
                                )
                                .stream()
                                .map(SLOT_FORMAT::format)
                                .toList();
                        dates.add(new DateSlots(date, slots));
                    }

                    return new DoctorAvailabilityInformation(
                            doctor.name,
                            nonBlank(doctor.specialty),
                            nonBlank(doctor.department),
                            scheduleConfigured,
                            dates
                    );
                })
                .toList();

        return new AvailabilityResult(
                startDate,
                days,
                false,
                List.of(),
                results
        );
    }

    private static List<Doctor> selectDoctors(
            List<Doctor> activeDoctors,
            String requestedName
    ) {
        if (requestedName == null) {
            return activeDoctors;
        }

        List<Doctor> exactMatches = activeDoctors.stream()
                .filter(doctor ->
                        doctor.name.equalsIgnoreCase(requestedName))
                .toList();
        if (!exactMatches.isEmpty()) {
            return exactMatches;
        }

        String normalizedQuery = requestedName.toLowerCase(Locale.ROOT);
        return activeDoctors.stream()
                .filter(doctor ->
                        doctor.name.toLowerCase(Locale.ROOT)
                                .contains(normalizedQuery))
                .toList();
    }

    private static String normalizeDoctorName(String requestedName) {
        if (requestedName == null || requestedName.isBlank()) {
            return null;
        }
        String normalized = requestedName.trim()
                .replaceFirst("(?i)^dr\\.?\\s*", "");
        return normalized.isBlank() ? null : normalized;
    }

    private static String doctorLabel(Doctor doctor) {
        StringBuilder label = new StringBuilder(doctor.name);
        if (doctor.specialty != null && !doctor.specialty.isBlank()) {
            label.append(" — ").append(doctor.specialty.trim());
        }
        if (doctor.department != null && !doctor.department.isBlank()) {
            label.append(" (").append(doctor.department.trim()).append(')');
        }
        return label.toString();
    }

    private static String nonBlank(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
