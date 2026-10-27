package com.medicareconnect.controller;
import com.medicareconnect.entity.*;import com.medicareconnect.repository.*;
import org.springframework.web.bind.annotation.*;import org.springframework.http.*;import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.crypto.password.PasswordEncoder;import jakarta.validation.Valid;import jakarta.validation.constraints.*;
import java.util.*;
@RestController public class StaffController {
 private final UserRepository users;private final PatientRepository patients;private final DoctorRepository doctors;private final AppointmentRepository appointments;private final PasswordEncoder encoder;
 public StaffController(UserRepository u,PatientRepository p,DoctorRepository d,AppointmentRepository a,PasswordEncoder e){users=u;patients=p;doctors=d;appointments=a;encoder=e;}
 public record NewStaff(@NotBlank String fullName,@Email String email,@NotBlank String staffId,@Size(min=8) String password,@NotNull User.Role role){}
 @PostMapping("/api/admin/staff") public ResponseEntity<?> createStaff(@Valid @RequestBody NewStaff r){
  if(r.role()==User.Role.PATIENT)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Staff role required");
  if(users.existsByEmailIgnoreCase(r.email())||users.findByStaffIdIgnoreCase(r.staffId()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"Account exists");
  User u=new User();u.fullName=r.fullName();u.email=r.email();u.staffId=r.staffId();u.passwordHash=encoder.encode(r.password());u.role=r.role();users.save(u);return ResponseEntity.status(201).body(Map.of("id",u.id));
 }
 public record NewDoctor(@NotBlank String name,String specialty,String department,String room){}
 @PostMapping("/api/admin/doctors") public ResponseEntity<?> createDoctor(@Valid @RequestBody NewDoctor r){Doctor d=new Doctor();d.name=r.name();d.specialty=r.specialty();d.department=r.department();d.room=r.room();doctors.save(d);return ResponseEntity.status(201).body(Map.of("id",d.id));}
 @GetMapping("/api/reception/appointments") public List<Map<String,Object>> allAppointments(){return appointments.findAll().stream().map(a->{Map<String,Object> m=new LinkedHashMap<>();m.put("id",a.id);m.put("patientId",a.patient.id);m.put("patientName",a.patient.user.fullName);m.put("doctorName",a.doctor.name);m.put("appointmentTime",a.appointmentTime);m.put("status",a.status);return m;}).toList();}
 public record StatusUpdate(@NotNull Appointment.Status status){}
 @PatchMapping("/api/reception/appointments/{id}/status") public Map<String,Object> status(@PathVariable Long id,@RequestBody StatusUpdate r){Appointment a=appointments.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));a.status=r.status();appointments.save(a);return Map.of("id",a.id,"status",a.status);}
 @GetMapping("/api/reception/patients") public List<Map<String,Object>> listPatients(){return patients.findAll().stream().map(p->Map.<String,Object>of("id",p.id,"name",p.user.fullName,"email",p.user.email)).toList();}
}
