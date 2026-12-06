package com.medicareconnect.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import jakarta.servlet.DispatcherType;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;

@Configuration
public class SecurityConfig {

    private static final String JWT_ISSUER = "medicare-connect";

    // Password Encoder
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // JWT Encoder
    @Bean
    public JwtEncoder jwtEncoder(
            @Value("${app.jwt.secret}") String secret
    ) {

        validateSecret(secret);

        return new NimbusJwtEncoder(
                new ImmutableSecret<>(
                        secret.getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    // JWT Decoder
    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${app.jwt.secret}") String secret
    ) {

        validateSecret(secret);

        SecretKeySpec key = new SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        );

        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        decoder.setJwtValidator(
                JwtValidators.createDefaultWithIssuer(JWT_ISSUER)
        );

        return decoder;
    }

    // JWT Secret Validation
    private void validateSecret(String secret) {

        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {

            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // JWT Role Configuration
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter authorities =
                new JwtGrantedAuthoritiesConverter();

        authorities.setAuthoritiesClaimName("roles");
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(authorities);

        return converter;
    }

    // Security Filter Chain
    @Bean
    public SecurityFilterChain securityFilterChain(

            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter

    ) throws Exception {

        http

                // Disable CSRF for stateless REST APIs
                .csrf(csrf -> csrf.disable())

                // Enable CORS
                .cors(cors ->
                        cors.configurationSource(corsConfigurationSource)
                )

                // Stateless JWT Authentication
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Framework Error Handling
                        .dispatcherTypeMatchers(
                                DispatcherType.ERROR
                        ).permitAll()

                        .requestMatchers("/error").permitAll()

                        // Patient Registration
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register"
                        ).permitAll()

                        // Patient and Staff Login
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/staff/login"
                        ).permitAll()

                        // Patient Email OTP Password Reset
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/forgot-password",
                                "/api/auth/verify-reset-otp",
                                "/api/auth/reset-password"
                        ).permitAll()

                        // Existing Staff Password Recovery
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/staff/password-reset/request",
                                "/api/auth/password-reset/verify",
                                "/api/auth/password-reset/confirm",
                                "/api/auth/password-reset/resend"
                        ).permitAll()

                        // Account Invitations
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/invitations/accept"
                        ).permitAll()

                        // PayHere Payment Callback
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/payhere/notify"
                        ).permitAll()

                        // Doctors may only manage their own profile.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/doctors/me"
                        ).hasRole("DOCTOR")
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/doctors/me"
                        ).hasRole("DOCTOR")

                        // Allow public doctor information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health",
                                "/api/doctors/**"
                        ).permitAll()

                        // Doctor Availability
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/doctors/*/availability"
                        ).permitAll()

                        // AI Assistant Availability
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/availability"
                        ).permitAll()

                        // AI Assistant Patient Information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/patient-info"
                        ).hasRole("PATIENT")

                        // Change Password
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password",
                                "/api/staff/change-password"
                        ).authenticated()

                        // Admin Module
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Receptionist Module
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Doctor Module
                        .requestMatchers(
                                "/api/clinical/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR"
                        )

                        // Patient Profile
                        .requestMatchers(
                                "/api/patients/me"
                        ).hasRole("PATIENT")

                        // Patient Appointment History
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        // Patient Appointment Booking
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        // Appointment Cancellation
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Appointment Rescheduling
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Channel Status
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/*/channel",
                                "/api/appointments/channel-status"
                        ).hasRole("PATIENT")

                        // Patient Healthcare Records
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me",
                                "/api/prescriptions/me",
                                "/api/payments/me",
                                "/api/qr/me",
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        // Patient Payments
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/*/payhere"
                        ).hasRole("PATIENT")

                        // Staff QR Scanner
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/staff/qr/verify",
                                "/api/patients/qr/resolve"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST",
                                "DOCTOR",
                                "PHARMACIST",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Patient Journey Management
                        .requestMatchers(
                                "/api/staff/journey/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST",
                                "DOCTOR",
                                "PHARMACIST",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Department Reports
                        .requestMatchers(
                                "/api/department/reports",
                                "/api/department/reports/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Diagnostic Test Worklist
                        .requestMatchers(
                                "/api/department/test-requests",
                                "/api/department/test-requests/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Medical Report Upload
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/report-files/*/upload"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Medical Report Download
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/report-files/*/download"
                        ).authenticated()

                        // Pharmacy Module
                        .requestMatchers(
                                "/api/pharmacy/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "PHARMACIST"
                        )

                        // Receipt Download
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/receipts/*"
                        ).authenticated()

                        // Deny Unauthorized Endpoints
                        .anyRequest().denyAll()
                )

                // JWT Authentication
                .oauth2ResourceServer(oauth ->
                        oauth.jwt(jwt ->
                                jwt.jwtAuthenticationConverter(
                                        jwtAuthenticationConverter
                                )
                        )
                );

        return http.build();
    }
}