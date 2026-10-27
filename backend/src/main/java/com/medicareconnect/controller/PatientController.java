package com.medicareconnect.controller;
import com.medicareconnect.entity.*;import com.medicareconnect.repository.*;
import org.springframework.security.oauth2.jwt.Jwt;import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;import org.springframework.web.server.ResponseStatusException;import org.springframework.http.HttpStatus;
@RestController @RequestMapping("/api/patients") public class PatientController {
 private final PatientRepository patients;public PatientController(PatientRepository p){patients=p;}
 public record Profile(Long id,String name,String email,String phone,String gender,String address,java.time.LocalDate dateOfBirth){}
 @GetMapping("/me") public Profile me(@AuthenticationPrincipal Jwt jwt){Patient p=patients.findByUserId(Long.valueOf(jwt.getSubject())).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Patient not found"));return view(p);}
 @PutMapping("/me") public Profile update(@AuthenticationPrincipal Jwt jwt,@RequestBody Update req){Patient p=patients.findByUserId(Long.valueOf(jwt.getSubject())).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));p.gender=req.gender();p.address=req.address();p.dateOfBirth=req.dateOfBirth();patients.save(p);return view(p);}
 public record Update(String gender,String address,java.time.LocalDate dateOfBirth){}
 private Profile view(Patient p){return new Profile(p.id,p.user.fullName,p.user.email,p.user.phone,p.gender,p.address,p.dateOfBirth);}
}
