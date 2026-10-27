package com.medicareconnect.repository;
import com.medicareconnect.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface AppointmentRepository extends JpaRepository<Appointment,Long> {
 List<Appointment> findByPatientUserIdOrderByAppointmentTimeDesc(Long userId);
 boolean existsByDoctorIdAndAppointmentTimeAndStatusNot(Long doctorId,java.time.LocalDateTime appointmentTime,Appointment.Status status);
}
