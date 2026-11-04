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

    // Encrypt passwords before saving them
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Generate JWT tokens after successful login
    @Bean
    public JwtEncoder jwtEncoder(
            @Value("${app.jwt.secret}") String secret
    ) {
        // Check whether the JWT secret is strong enough
        validateSecret(secret);

        return new NimbusJwtEncoder(
                new ImmutableSecret<>(
                        secret.getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    // Verify incoming JWT tokens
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

    // Validate JWT secret length
    private void validateSecret(String secret) {
        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // Convert JWT roles into Spring Security roles
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter authorities =
                new JwtGrantedAuthoritiesConverter();

        authorities.setAuthoritiesClaimName("roles");
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(
                authorities
        );

        return converter;
    }

    // Configure access permissions for backend APIs
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
                // Use stateless JWT authentication
                .csrf(csrf -> csrf.disable())

                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource
                ))

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Public registration and login
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register",
                                "/api/auth/login"
                        ).permitAll()

                        // Public health and doctor information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health",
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

                        // Receptionist APIs
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Doctor clinical APIs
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

                        // Patient appointment management
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel",
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Patient reports, prescriptions, payments and QR
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me",
                                "/api/prescriptions/me",
                                "/api/payments/me",
                                "/api/qr/me"
                        ).hasRole("PATIENT")

                        // Patient journey history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        // Staff QR verification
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

                        // Staff journey tracking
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

                        // Lab, X-ray, Scan and Doctor report APIs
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

                        // Deny access to unspecified APIs
                        .anyRequest().denyAll()
                )

                // Validate Bearer JWT on protected requests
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
