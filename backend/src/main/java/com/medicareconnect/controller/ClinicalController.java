// Provides a health check endpoint for the clinical service. 
// It is used to check the status of the clinical service.package com.medicareconnect.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/clinical")
public class ClinicalController {

    @GetMapping("/health")
    public Map<String, String> clinicalHealth() {

        return Map.of(
                "service", "clinical",
                "status", "UP"
        );
    }
}
