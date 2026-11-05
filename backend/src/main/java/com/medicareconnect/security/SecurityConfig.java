package com.medicareconnect.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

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

    // Encrypt user passwords using BCrypt
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Generate JWT tokens after successful login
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

    // Validate incoming JWT tokens
    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${app.jwt.secret}") String secret
    ) {
        validateSecret(secret);

        SecretKeySpec key = new SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        );

        return NimbusJwtDecoder
                .withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    // Require a strong JWT secret
    private void validateSecret(String secret) {
        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // Convert JWT roles into Spring Security authorities
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter authorities =
                new JwtGrantedAuthoritiesConverter();

        // Read the roles claim from JWT
        authorities.setAuthoritiesClaimName("roles");

        // Convert PATIENT to ROLE_PATIENT
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(
                authorities
        );

        return converter;
    }

    // Configure authentication and API permissions
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
                // Disable CSRF for stateless Bearer-token APIs
                .csrf(csrf -> csrf.disable())

                // Allow configured frontend origins
                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource
                ))

                // Do not create server-side sessions
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Anyone can register as a patient
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register"
                        ).permitAll()

                        // Patients and staff can log in
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login"
                        ).permitAll()

                        // Public backend health check
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health"
                        ).permitAll()

                        // Public doctor information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/doctors/**"
                        ).permitAll()

                        // Logged-in users can change passwords
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password"
                        ).authenticated()

                        // Admin-only APIs
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Admin and receptionist APIs
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Doctor and admin clinical APIs
                        .requestMatchers(
                                "/api/clinical/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR"
                        )

                        // Patients can manage their profiles
                        .requestMatchers(
                                "/api/patients/me"
                        ).hasRole("PATIENT")

                        // Patients can view appointments
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        // Patients can book appointments
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        // Patients can cancel appointments
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Patients can reschedule appointments
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Patients can view their reports
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me"
                        ).hasRole("PATIENT")

                        // Patients can view their prescriptions
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/prescriptions/me"
                        ).hasRole("PATIENT")

                        // Patients can view payment details
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/payments/me"
                        ).hasRole("PATIENT")

                        // Patients can access their QR tokens
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/qr/me"
                        ).hasRole("PATIENT")

                        // Patients can view their own journey history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        // Authorized staff can verify patient QR codes
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/staff/qr/verify"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST",
                                "DOCTOR",
                                "PHARMACIST",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Staff can access patient journey APIs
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

                        // Authorized departments can manage reports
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

                        // Authorized staff can upload report files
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

                        // Logged-in users may request downloads
                        // Controller checks ownership and department
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/report-files/*/download"
                        ).authenticated()

                        // Block all other unspecified endpoints
                        .anyRequest().denyAll()
                )

                // Validate Bearer JWT tokens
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
