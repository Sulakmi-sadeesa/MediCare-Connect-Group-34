package com.medicareconnect.controller;

import com.medicareconnect.service.AiAssistantService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/assistant")
public class AiAssistantController {

    private final AiAssistantService assistant;

    public AiAssistantController(AiAssistantService assistant) {
        this.assistant = assistant;
    }

    @GetMapping("/patient-info")
    public ResponseEntity<AiAssistantService.PatientInformation> patientInformation(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long authenticatedUserId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(assistant.patientInformation(authenticatedUserId));
    }

    @GetMapping("/availability")
    public ResponseEntity<AiAssistantService.AvailabilityResult> availability(
            @RequestParam LocalDate startDate,
            @RequestParam(defaultValue = "1") int days,
            @RequestParam(required = false) String doctorName
    ) {
        if (doctorName != null && doctorName.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor name must not exceed 100 characters"
            );
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(assistant.availability(startDate, days, doctorName));
    }
}
