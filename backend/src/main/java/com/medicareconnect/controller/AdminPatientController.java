package com.medicareconnect.controller;

import com.medicareconnect.entity.Appointment;
import com.medicareconnect.repository.PatientRepository;
import com.medicareconnect.repository.AppointmentRepository;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/admin/patients")
public class AdminPatientController {

    private final PatientRepository patients;

    private final AppointmentRepository appointments;

    public AdminPatientController(
            PatientRepository patients,
            AppointmentRepository appointments) {

        this.patients = patients;

        this.appointments = appointments;
    }

    // Retrieve all registered patient profiles
    @GetMapping
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list() {

        return patients.findAllByOrderByIdDesc()

                .stream()

                .map(p -> {

                    Map<String, Object> row =
                            new LinkedHashMap<>();

                    row.put("id", p.id);

                    row.put(
                            "patientId",
                            p.patientId == null ||
                            p.patientId.isBlank()

                            ? "PID-" + String.format(
                                    "%04d",
                                    p.user.id
                            )

                            : p.patientId
                    );

                    row.put("name", p.user.fullName);

                    row.put("email", p.user.email);

                    row.put("phone", p.user.phone);

                    row.put("nationalId", p.nationalId);

                    row.put("address", p.address);

                    row.put("gender", p.gender);

                    row.put("dateOfBirth", p.dateOfBirth);

                    row.put(
                            "registered",
                            p.registeredAt == null

                            ? null

                            : p.registeredAt
                                .atZone(
                                    ZoneId.of("Asia/Colombo")
                                )
                                .toLocalDate()
                    );

                    row.put(
                            "status",
                            Boolean.FALSE.equals(
                                    p.user.enabled
                            )

                            ? "Inactive"
                            : "Active"
                    );

                    row.put(
                            "lastVisit",
                            appointments
                                .findByPatientIdOrderByAppointmentTimeDesc(
                                        p.id
                                )
                                .stream()
                                .filter(x ->
                                    x.status ==
                                    Appointment.Status.COMPLETED

                                    && !x.appointmentTime.isAfter(
                                        LocalDateTime.now(
                                            ZoneId.of("Asia/Colombo")
                                        )
                                    )
                                )
                                .findFirst()
                                .map(x ->
                                    x.appointmentTime.toLocalDate()
                                )
                                .orElse(null)
                    );

                    return row;

                }).toList();
    }
}