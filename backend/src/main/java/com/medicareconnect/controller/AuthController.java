package com.medicareconnect.controller;
import com.medicareconnect.entity.*;
import com.medicareconnect.repository.*;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
@RestController @RequestMapping("/api/auth") public class AuthController {
 private final UserRepository users;private final PatientRepository patients;private final PasswordEncoder encoder;private final JwtEncoder jwt;
 public AuthController(UserRepository u,PatientRepository p,PasswordEncoder e,JwtEncoder j){users=u;patients=p;encoder=e;jwt=j;}
 public record Register(@NotBlank String fullName,@Email @NotBlank String email,@NotBlank String phone,@Size(min=8) String password){}
 public record Login(@NotBlank String identifier,@NotBlank String password){}
 public record AuthResponse(String token,Long userId,String fullName,String role){}
 @PostMapping("/register") public ResponseEntity<?> register(@Valid @RequestBody Register r){
  if(users.existsByEmailIgnoreCase(r.email()))return ResponseEntity.status(409).body(Map.of("error","Email already registered"));
  User u=new User();u.fullName=r.fullName();u.email=r.email().trim().toLowerCase();u.phone=r.phone();u.passwordHash=encoder.encode(r.password());u.role=User.Role.PATIENT;users.save(u);
  Patient patient=new Patient();patient.user=u;patients.save(patient);
  return ResponseEntity.status(201).body(Map.of("id",u.id,"message","Registered successfully"));
 }
 @PostMapping("/login") public ResponseEntity<?> login(@Valid @RequestBody Login r){
  User u=users.findByEmailIgnoreCase(r.identifier()).or(()->users.findByStaffIdIgnoreCase(r.identifier())).orElse(null);
  if(u==null||!encoder.matches(r.password(),u.passwordHash))return ResponseEntity.status(401).body(Map.of("error","Invalid credentials"));
  Instant now=Instant.now();JwtClaimsSet claims=JwtClaimsSet.builder().issuer("medicare-connect").subject(u.id.toString()).issuedAt(now).expiresAt(now.plusSeconds(3600)).claim("roles",List.of(u.role.name())).build();
  String token=jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims)).getTokenValue();
  return ResponseEntity.ok(new AuthResponse(token,u.id,u.fullName,u.role.name()));
 }
}
