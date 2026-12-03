package com.medicareconnect.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class NotifyLkSmsSender implements SmsSender {

    private static final URI SEND_ENDPOINT =
            URI.create("https://app.notify.lk/api/v1/send");

    private final String userId;
    private final String apiKey;
    private final String senderId;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public NotifyLkSmsSender(
            @Value("${app.sms.notifylk.user-id:}") String userId,
            @Value("${app.sms.notifylk.api-key:}") String apiKey,
            @Value("${app.sms.notifylk.sender-id:}") String senderId,
            ObjectMapper objectMapper
    ) {
        this.userId = userId;
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    @Override
    public boolean isConfigured() {
        return !userId.isBlank() && !apiKey.isBlank() && !senderId.isBlank();
    }

    @Override
    public void send(String recipient, String message) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SMS delivery is not configured. Set the Notify.lk credentials and approved sender ID."
            );
        }

        Map<String, String> parameters = new LinkedHashMap<>();
        parameters.put("user_id", userId);
        parameters.put("api_key", apiKey);
        parameters.put("sender_id", senderId);
        parameters.put("to", recipient);
        parameters.put("message", message);

        String form = parameters.entrySet().stream()
                .map(entry -> encode(entry.getKey()) + "=" + encode(entry.getValue()))
                .collect(java.util.stream.Collectors.joining("&"));
        HttpRequest request = HttpRequest.newBuilder(SEND_ENDPOINT)
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw deliveryUnavailable();
            }

            JsonNode result = objectMapper.readTree(response.body());
            if (!"success".equalsIgnoreCase(result.path("status").asText())) {
                throw deliveryUnavailable();
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw deliveryUnavailable();
        } catch (IOException exception) {
            throw deliveryUnavailable();
        }
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private ResponseStatusException deliveryUnavailable() {
        return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "The SMS provider could not deliver the verification code. Please try again."
        );
    }
}
