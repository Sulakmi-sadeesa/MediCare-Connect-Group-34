package com.medicareconnect.controller;

import com.medicareconnect.service.QrService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/qr")
public class QrController {

    private final QrService qrService;

    public QrController(QrService qrService) {
        this.qrService = qrService;
    }

    public record QrResponse(
            String qrToken,
            String patientId,
            String patientName
    ) {}

    @GetMapping("/me")
    public QrResponse getMyQr(
            @AuthenticationPrincipal Jwt jwt) {

        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required"
            );
        }

        Long userId;

        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authentication token"
            );
        }

        QrService.QrDetails qr = qrService.getOrCreateQr(userId);

        return new QrResponse(
                qr.qrToken(),
                qr.patientId(),
                qr.patientName()
        );
    }
}
