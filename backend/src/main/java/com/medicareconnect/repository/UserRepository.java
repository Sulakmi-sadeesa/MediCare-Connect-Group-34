package com.medicareconnect.repository;
import com.medicareconnect.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface UserRepository extends JpaRepository<User,Long> {
 Optional<User> findByEmailIgnoreCase(String email);
 Optional<User> findByStaffIdIgnoreCase(String staffId);
 boolean existsByEmailIgnoreCase(String email);
}
