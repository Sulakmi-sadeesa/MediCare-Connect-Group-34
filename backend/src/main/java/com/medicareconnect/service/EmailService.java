package com.medicareconnect.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private static final Logger logger =
            LoggerFactory.getLogger(EmailService.class);

    private final RestClient restClient;

    @Value("${app.brevo.api-key:}")
    private String apiKey;

    @Value("${app.brevo.sender-email:}")
    private String senderEmail;

    @Value("${app.brevo.sender-name:MediCare Connect}")
    private String senderName;

    public EmailService() {

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(5000);

        factory.setReadTimeout(10000);

        this.restClient = RestClient.builder()

                .baseUrl("https://api.brevo.com/v3")

                .requestFactory(factory)

                .build();
    }

    // Check Brevo configuration
    public void check() {

        if (apiKey == null || apiKey.isBlank()) {

            logger.error(
                    "Brevo configuration error: API key is missing."
            );

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );
        }

        if (senderEmail == null || senderEmail.isBlank()) {

            logger.error(
                    "Brevo configuration error: Sender email is missing."
            );

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );
        }

        logger.info("Brevo configuration is available.");
    }

    // Send password reset OTP
    public void send(String email, String otp) {

        check();

        String htmlContent = """
                <!DOCTYPE html>
                <html>
                <body style="font-family:Arial,sans-serif;
                             background:#f1f5f9;
                             padding:25px;">

                    <div style="max-width:500px;
                                margin:auto;
                                background:#ffffff;
                                padding:30px;
                                border-radius:12px;
                                border:1px solid #e2e8f0;">

                        <h2 style="color:#2563eb;
                                   text-align:center;">
                            MediCare Connect
                        </h2>

                        <h3 style="color:#172238;">
                            Password Reset Verification
                        </h3>

                        <p>Hello,</p>

                        <p>
                            We received a request to reset
                            your MediCare Connect password.
                        </p>

                        <p>
                            Please use the verification code below.
                        </p>

                        <div style="background:#eff6ff;
                                    padding:20px;
                                    text-align:center;
                                    border-radius:8px;">

                            <h1 style="color:#2563eb;
                                       letter-spacing:8px;
                                       margin:0;">
                                %s
                            </h1>

                        </div>

                        <p>
                            This verification code expires
                            in 5 minutes.
                        </p>

                        <p>
                            Do not share this code with anyone.
                        </p>

                        <p>
                            If you did not request a password
                            reset, please ignore this email.
                        </p>

                        <hr style="border:0;
                                   border-top:1px solid #e2e8f0;">

                        <p style="color:#64748b;
                                  font-size:12px;
                                  text-align:center;">
                            MediCare Connect
                        </p>

                    </div>

                </body>
                </html>
                """.formatted(otp);

        Map<String, Object> requestBody = Map.of(

                "sender", Map.of(
                        "name", senderName,
                        "email", senderEmail.trim()
                ),

                "to", List.of(
                        Map.of("email", email.trim())
                ),

                "subject",
                "MediCare Connect - Password Reset OTP",

                "htmlContent", htmlContent
        );

        try {

            logger.info(
                    "Sending transactional email to Brevo."
            );

            var response = restClient.post()

                    .uri("/smtp/email")

                    .header("api-key", apiKey.trim())

                    .contentType(MediaType.APPLICATION_JSON)

                    .accept(MediaType.APPLICATION_JSON)

                    .body(requestBody)

                    .retrieve()

                    .toBodilessEntity();

            logger.info(
                    "Brevo accepted password reset email. HTTP status: {}",
                    response.getStatusCode()
            );

        } catch (RestClientResponseException e) {

            logger.error(
                    "Brevo email request failed. HTTP status: {}",
                    e.getStatusCode()
            );

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );

        } catch (Exception e) {

            logger.error(
                    "Brevo email request failed: {}",
                    e.getClass().getSimpleName()
            );

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );
        }
    }
}