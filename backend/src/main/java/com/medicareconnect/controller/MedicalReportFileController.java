package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/report-files")
public class MedicalReportFileController {

    private final MedicalReportRepository reports;
    private final StaffRepository staff;
    private final Path storageDirectory;

    public MedicalReportFileController(
            MedicalReportRepository reports,
            StaffRepository staff,
            @Value("${app.upload.directory:./private-report-files}")
            String storagePath
    ) {
        this.reports = reports;
        this.staff = staff;
        this.storageDirectory = Paths.get(storagePath)
                .toAbsolutePath()
                .normalize();
    }

    // Upload a PDF or image to an existing draft report
    @PostMapping(
            value = "/{reportId}/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @Transactional
    public Map<String, Object> uploadReport(
            @PathVariable Long reportId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Staff currentStaff = getActiveStaff(jwt);
        MedicalReport report = findReport(reportId);

        if (!canManageReport(currentStaff, report)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized for this report"
            );
        }

        if (report.status != MedicalReport.Status.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only draft reports can be modified"
            );
        }

        if (file.isEmpty() ||
                file.getSize() > 10 * 1024 * 1024) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File must be between 1 byte and 10 MB"
            );
        }

        String contentType = detectFileType(file);

        String storedName = UUID.randomUUID() +
                extensionFor(contentType);

        Path destination = storageDirectory
                .resolve(storedName)
                .normalize();

        if (!destination.getParent()
                .equals(storageDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid storage path"
            );
        }

        String oldFile = report.storedFileName;

        try {
            Files.createDirectories(storageDirectory);

            // Do not overwrite another file
            try (InputStream input = file.getInputStream()) {
                Files.copy(
                        input,
                        destination,
                        StandardCopyOption.COPY_ATTRIBUTES
                );
            }

            report.storedFileName = storedName;
            report.originalFileName =
                    safeFileName(file.getOriginalFilename());
            report.fileContentType = contentType;
            report.fileSize = file.getSize();

            reports.saveAndFlush(report);

            // Delete the old file only after saving metadata
            if (oldFile != null) {
                try {
                    Files.deleteIfExists(
                            safeStoredPath(oldFile)
                    );
                } catch (IOException ignored) {
                    // Old file cleanup can be retried later
                }
            }

        } catch (IOException ex) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException ignored) {
                // Cleanup failure
            }

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to store report file"
            );
        } catch (RuntimeException ex) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException ignored) {
                // Cleanup failure
            }
            throw ex;
        }

        return Map.of(
                "reportId", report.id,
                "fileName", report.originalFileName,
                "fileSize", report.fileSize,
                "message", "Report file uploaded successfully"
        );
    }

    // Download a report file with authorization
    @GetMapping("/{reportId}/download")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadReport(
            @PathVariable Long reportId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        MedicalReport report = findReport(reportId);

        if (!canDownload(jwt, report)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized to download this report"
            );
        }

        if (report.storedFileName != null && isValidFileName(report.storedFileName)) {
            Path path = storageDirectory.resolve(report.storedFileName).normalize();
            if (Files.isRegularFile(path) && path.getParent().equals(storageDirectory)) {
                Resource resource = new FileSystemResource(path);
                String fileName = report.originalFileName == null ? "medical-report" : report.originalFileName;
                MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
                if (report.fileContentType != null) {
                    try {
                        mediaType = MediaType.parseMediaType(report.fileContentType);
                    } catch (Exception ignored) {}
                }
                return ResponseEntity.ok()
                        .contentType(mediaType)
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                        .body(resource);
            }
        }

        // Fallback: Generate clinical report document on the fly
        String content = "====================================================\n" +
                "           WADDUWA CLINIC (PVT) LTD\n" +
                "       SMART HEALTHCARE MEDICAL REPORT\n" +
                "====================================================\n\n" +
                "Report ID    : " + report.id + "\n" +
                "Report Title : " + report.title + "\n" +
                "Department   : " + (report.department != null ? report.department.name() : "GENERAL") + "\n" +
                "Status       : " + report.status.name() + "\n" +
                "Date Created : " + report.createdAt + "\n" +
                "Date Finished: " + (report.completedAt != null ? report.completedAt : "N/A") + "\n\n" +
                "---------------- PATIENT INFORMATION ---------------\n" +
                "Patient ID   : " + (report.patient.patientId != null ? report.patient.patientId : "PID-" + report.patient.id) + "\n" +
                "Patient Name : " + report.patient.user.fullName + "\n" +
                "Contact Phone: " + report.patient.user.phone + "\n\n" +
                "---------------- CLINICAL FINDINGS & SUMMARY -------\n" +
                (report.summary != null ? report.summary : "No clinical findings recorded.") + "\n\n" +
                "====================================================\n" +
                "Certified by Wadduwa Clinic Smart Healthcare System\n" +
                "====================================================\n";

        byte[] bytes = content.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        org.springframework.core.io.ByteArrayResource resource = new org.springframework.core.io.ByteArrayResource(bytes);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"report-" + report.id + ".txt\"")
                .contentType(MediaType.TEXT_PLAIN)
                .contentLength(bytes.length)
                .body(resource);
    }

    private boolean isValidFileName(String fileName) {
        return fileName != null && fileName.matches("[a-fA-F0-9-]{36}\\.(pdf|jpg|png)");
    }

    // Identify supported files using their content signatures
    private String detectFileType(MultipartFile file) {
        byte[] header = new byte[12];

        try (InputStream input = file.getInputStream()) {
            int count = input.read(header);

            if (count >= 5 &&
                    header[0] == '%' &&
                    header[1] == 'P' &&
                    header[2] == 'D' &&
                    header[3] == 'F' &&
                    header[4] == '-') {
                return "application/pdf";
            }

            if (count >= 3 &&
                    (header[0] & 0xFF) == 0xFF &&
                    (header[1] & 0xFF) == 0xD8 &&
                    (header[2] & 0xFF) == 0xFF) {
                return "image/jpeg";
            }

            byte[] png = {
                    (byte) 137, 80, 78, 71,
                    13, 10, 26, 10
            };

            if (count >= 8) {
                boolean validPng = true;

                for (int i = 0; i < png.length; i++) {
                    if (header[i] != png[i]) {
                        validPng = false;
                        break;
                    }
                }

                if (validPng) {
                    return "image/png";
                }
            }

        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot read uploaded file"
            );
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only PDF, JPG and PNG files are allowed"
        );
    }

    private String extensionFor(String type) {
        return switch (type) {
            case "application/pdf" -> ".pdf";
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            default -> throw new IllegalArgumentException(
                    "Unsupported file type"
            );
        };
    }

    private String safeFileName(String original) {
        if (original == null || original.isBlank()) {
            return "medical-report";
        }

        String cleaned = original.replace('\\', '/');
        cleaned = cleaned.substring(
                cleaned.lastIndexOf('/') + 1
        );

        cleaned = cleaned.replaceAll(
                "[\\r\\n\\x00-\\x1F]",
                "_"
        );

        return cleaned.length() > 200
                ? cleaned.substring(0, 200)
                : cleaned;
    }

    private Path safeStoredPath(String fileName) {
        if (!fileName.matches(
                "[a-fA-F0-9-]{36}\\.(pdf|jpg|png)"
        )) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Invalid stored file name"
            );
        }

        Path path = storageDirectory
                .resolve(fileName)
                .normalize();

        if (!path.getParent().equals(storageDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Invalid storage location"
            );
        }

        return path;
    }

    private MedicalReport findReport(Long id) {
        return reports.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Report not found"
                        )
                );
    }

    private Staff getActiveStaff(Jwt jwt) {
        Long userId = Long.valueOf(jwt.getSubject());

        return staff.findByUserId(userId)
                .filter(s -> s.active)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Active staff account required"
                        )
                );
    }

    // Match report department with the logged-in staff role
    private boolean canManageReport(
            Staff currentStaff,
            MedicalReport report
    ) {
        User.Role role = currentStaff.user.role;

        if (role == User.Role.ADMIN) {
            return true;
        }

        if (report.department == null) {
            return false;
        }

        return switch (report.department) {
            case LAB -> role == User.Role.LAB;
            case XRAY -> role == User.Role.XRAY;
            case SCAN -> role == User.Role.SCAN;
            case CONSULTATION -> role == User.Role.DOCTOR;
        };
    }

    // Patients can download only their completed reports
    private boolean canDownload(
            Jwt jwt,
            MedicalReport report
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        if (report.patient.user.id.equals(userId)) {
            return report.status ==
                    MedicalReport.Status.COMPLETED;
        }

        return staff.findByUserId(userId)
                .filter(s -> s.active)
                .map(s ->
                        (s.user.role == User.Role.DOCTOR &&
                                report.status == MedicalReport.Status.COMPLETED) ||
                                canManageReport(s, report)
                )
                .orElse(false);
    }
}
