package com.medicareconnect.controller;
import com.medicareconnect.entity.Doctor;import com.medicareconnect.repository.DoctorRepository;
import org.springframework.web.bind.annotation.*;import java.util.*;
@RestController @RequestMapping("/api/doctors") public class DoctorController {
 private final DoctorRepository repo;public DoctorController(DoctorRepository r){repo=r;}
 public record DoctorView(Long id,String name,String specialty,String department,String room){}
 @GetMapping public List<DoctorView> all(){return repo.findAll().stream().filter(d->d.active).map(d->new DoctorView(d.id,d.name,d.specialty,d.department,d.room)).toList();}
}
