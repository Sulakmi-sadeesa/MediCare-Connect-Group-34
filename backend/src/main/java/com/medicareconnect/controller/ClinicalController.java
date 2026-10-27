package com.medicareconnect.controller;
import com.medicareconnect.entity.*;import com.medicareconnect.repository.*;
import org.springframework.web.bind.annotation.*;import org.springframework.http.*;import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.oauth2.jwt.Jwt;import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.constraints.*;import jakarta.validation.Valid;import java.util.*;
@RestController public class ClinicalController {
 private final MedicalReportRepository reports;private final PrescriptionRepository prescriptions;private final PatientRepository patients;private final DoctorRepository doctors;
 public ClinicalController(MedicalReportRepository r,PrescriptionRepository pr,PatientRepository p,DoctorRepository d){reports=r;prescriptions=pr;patients=p;doctors=d;}
 public record ReportView(Long id,String title,String summary,java.time.LocalDateTime createdAt){}
 public record PrescriptionView(Long id,String doctorName,String instructions,java.time.LocalDateTime createdAt){}
 @GetMapping("/api/reports/me") public List<ReportView> reports(@AuthenticationPrincipal Jwt jwt){return reports.findByPatientUserIdOrderByCreatedAtDesc(Long.valueOf(jwt.getSubject())).stream().map(r->new ReportView(r.id,r.title,r.summary,r.createdAt)).toList();}
 @GetMapping("/api/prescriptions/me") public List<PrescriptionView> prescriptions(@AuthenticationPrincipal Jwt jwt){return prescriptions.findByPatientUserIdOrderByCreatedAtDesc(Long.valueOf(jwt.getSubject())).stream().map(r->new PrescriptionView(r.id,r.doctor.name,r.instructions,r.createdAt)).toList();}
 public record NewReport(@NotNull Long patientId,@NotBlank String title,String summary){}
 @PostMapping("/api/clinical/reports") public ResponseEntity<?> createReport(@Valid @RequestBody NewReport req){MedicalReport r=new MedicalReport();r.patient=patients.findById(req.patientId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));r.title=req.title();r.summary=req.summary();reports.save(r);return ResponseEntity.status(201).body(Map.of("id",r.id));}
 public record NewPrescription(@NotNull Long patientId,@NotNull Long doctorId,@NotBlank String instructions){}
 @PostMapping("/api/clinical/prescriptions") public ResponseEntity<?> createPrescription(@Valid @RequestBody NewPrescription req){Prescription r=new Prescription();r.patient=patients.findById(req.patientId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));r.doctor=doctors.findById(req.doctorId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));r.instructions=req.instructions();prescriptions.save(r);return ResponseEntity.status(201).body(Map.of("id",r.id));}
}
