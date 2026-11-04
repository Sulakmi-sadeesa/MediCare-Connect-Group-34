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

    // Validate JWT tokens received from users
    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${app.jwt.secret}") String secret
    ) {
        validateSecret(secret);

        // Create the secret key for JWT verification
        SecretKeySpec key = new SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        );

        // Accept JWT tokens signed using HS256
        return NimbusJwtDecoder
                .withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    // Make sure the JWT secret contains at least 32 bytes
    private void validateSecret(String secret) {
        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {

            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // Convert JWT roles into Spring Security permissions
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        // Read the roles stored inside the JWT token
        JwtGrantedAuthoritiesConverter authorities =
                new JwtGrantedAuthoritiesConverter();

        authorities.setAuthoritiesClaimName("roles");

        // Convert PATIENT into ROLE_PATIENT, etc.
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(
                authorities
        );

        return converter;
    }

    // Configure security rules for all backend APIs
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
                // Disable CSRF for the stateless JWT API
                .csrf(csrf -> csrf.disable())

                // Allow configured patient and staff frontend origins
                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource
                ))

                // Do not create server-side login sessions
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                // Define which users can access each API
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

                        // Anyone can check backend health
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health"
                        ).permitAll()

                        // Anyone can view public doctor information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/doctors/**"
                        ).permitAll()

                        // Any logged-in user can change their password
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password"
                        ).authenticated()

                        // Only admins can access admin APIs
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Admins and receptionists can use reception APIs
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Admins and doctors can use clinical APIs
                        .requestMatchers(
                                "/api/clinical/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR"
                        )

                        // Only patients can view and update their profile
                        .requestMatchers(
                                "/api/patients/me"
                        ).hasRole("PATIENT")

                        // Patients can view their appointments
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        // Patients can book new appointments
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        // Patients can cancel their appointments
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Patients can reschedule their appointments
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Patients can view their medical reports
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me"
                        ).hasRole("PATIENT")

                        // Patients can view their prescriptions
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/prescriptions/me"
                        ).hasRole("PATIENT")

                        // Patients can view their payment information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/payments/me"
                        ).hasRole("PATIENT")

                        // Patients can generate or retrieve their QR token
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/qr/me"
                        ).hasRole("PATIENT")

                        // Patients can view their own journey history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        // Authorized staff can verify patient QR tokens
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

                        // Authorized staff can access journey APIs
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

                        // Block access to all unspecified APIs
                        .anyRequest().denyAll()
                )

                // Authenticate requests using JWT Bearer tokens
                .oauth2ResourceServer(oauth ->
                        oauth.jwt(jwt ->
                                jwt.jwtAuthenticationConverter(
                                        jwtAuthenticationConverter
                                )
                        )
                );

        // Build and return the security configuration
        return http.build();
    }
}
