// Medical reports contain sensitive patient data.
// The Controller/Security layer must verify that the caller is authorized to access the relevant patient record before creating a report.

package com.medicareconnect.service;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class MedicalReportService {

    private final MedicalReportRepository reports;
    private final PatientRepository patients;

    public MedicalReportService(
            MedicalReportRepository reports,
            PatientRepository patients) {

        this.reports = reports;
        this.patients = patients;
    }

    public record ReportView(
            Long id,
            String title,
            String summary,
            LocalDateTime createdAt
    ) {}

    public record NewReport(
            Long patientId,
            String title,
            String summary
    ) {}

    @Transactional(readOnly = true)
    public List<ReportView> myReports(Long userId) {

        return reports
                .findByPatientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public ReportView createReport(NewReport request) {

        if (request.patientId() == null ||
                request.title() == null ||
                request.title().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Patient and report title required"
            );
        }

        Patient patient = patients
                .findById(request.patientId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Patient not found"
                        )
                );

        MedicalReport report = new MedicalReport();
        report.patient = patient;
        report.title = request.title().trim();
        report.summary = request.summary();
        report.createdAt = LocalDateTime.now();

        return toView(reports.save(report));
    }

    private ReportView toView(MedicalReport report) {

        return new ReportView(
                report.id,
                report.title,
                report.summary,
                report.createdAt
        );
    }
}
