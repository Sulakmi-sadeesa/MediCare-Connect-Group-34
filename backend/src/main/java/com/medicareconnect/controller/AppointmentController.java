package com.medicareconnect.controller;
import com.medicareconnect.entity.*;import com.medicareconnect.repository.*;
import org.springframework.web.bind.annotation.*;import org.springframework.security.oauth2.jwt.Jwt;import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.*;import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;import jakarta.validation.constraints.*;import java.time.*;import java.util.*;
@RestController @RequestMapping("/api/appointments") public class AppointmentController {
 private final AppointmentRepository appointments;private final PatientRepository patients;private final DoctorRepository doctors;
 public AppointmentController(AppointmentRepository a,PatientRepository p,DoctorRepository d){appointments=a;patients=p;doctors=d;}
 public record Booking(@NotNull Long doctorId,@NotNull LocalDateTime appointmentTime,@NotBlank String service){}
 public record AppointmentView(Long id,Long patientId,Long doctorId,String doctorName,LocalDateTime appointmentTime,String service,String status){}
 private AppointmentView view(Appointment a){return new AppointmentView(a.id,a.patient.id,a.doctor.id,a.doctor.name,a.appointmentTime,a.service,a.status.name());}
 @GetMapping("/me") public List<AppointmentView> mine(@AuthenticationPrincipal Jwt jwt){return appointments.findByPatientUserIdOrderByAppointmentTimeDesc(Long.valueOf(jwt.getSubject())).stream().map(this::view).toList();}
 @PostMapping public ResponseEntity<?> book(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Booking r){
  Patient patient=patients.findByUserId(Long.valueOf(jwt.getSubject())).orElseThrow(()->new ResponseStatusException(HttpStatus.FORBIDDEN,"Patient account required"));
  Doctor doctor=doctors.findById(r.doctorId()).filter(d->d.active).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Doctor not found"));
  if(!r.appointmentTime().isAfter(LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Appointment must be in future");
  if(appointments.existsByDoctorIdAndAppointmentTimeAndStatusNot(doctor.id,r.appointmentTime(),Appointment.Status.CANCELLED))throw new ResponseStatusException(HttpStatus.CONFLICT,"Slot unavailable");
  Appointment a=new Appointment();a.patient=patient;a.doctor=doctor;a.appointmentTime=r.appointmentTime();a.service=r.service();appointments.save(a);return ResponseEntity.status(201).body(view(a));
 }
 @PatchMapping("/{id}/cancel") public AppointmentView cancel(@PathVariable Long id,@AuthenticationPrincipal Jwt jwt){
  Appointment a=appointments.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
  if(!a.patient.user.id.toString().equals(jwt.getSubject()))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  if(a.status!=Appointment.Status.BOOKED&&a.status!=Appointment.Status.CONFIRMED)throw new ResponseStatusException(HttpStatus.CONFLICT,"Cannot cancel");
  a.status=Appointment.Status.CANCELLED;return view(appointments.save(a));
 }
}
