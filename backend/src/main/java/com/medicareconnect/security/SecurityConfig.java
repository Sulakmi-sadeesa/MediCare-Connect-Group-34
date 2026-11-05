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

    // Encrypt user passwords
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Create JWT tokens after login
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

    // Check JWT secret length
    private void validateSecret(String secret) {
        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // Convert JWT roles to Spring Security roles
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

    // Define API access permissions
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
                // Stateless JWT API security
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

                        // Public patient registration
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register"
                        ).permitAll()

                        // Public login
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login"
                        ).permitAll()

                        // Public health and doctor information
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health",
                                "/api/doctors/**"
                        ).permitAll()

                        // Password change requires login
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password"
                        ).authenticated()

                        // Admin-only APIs
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Receptionist and admin APIs
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Clinical doctor APIs
                        .requestMatchers(
                                "/api/clinical/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR"
                        )

                        // Patient profile
                        .requestMatchers(
                                "/api/patients/me"
                        ).hasRole("PATIENT")

                        // Patient appointment history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        // Patient appointment booking
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        // Patient appointment cancellation
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Patient appointment rescheduling
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Patient medical records and payment history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me",
                                "/api/prescriptions/me",
                                "/api/payments/me",
                                "/api/qr/me",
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

                        // Patient journey management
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

                        // Department medical report management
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

                        // Upload medical report files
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

                        // Download reports after ownership check
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/report-files/*/download"
                        ).authenticated()

                        // Pharmacy inventory and dispensing
                        .requestMatchers(
                                "/api/pharmacy/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "PHARMACIST"
                        )

                        // Receipt download after ownership check
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/receipts/*"
                        ).authenticated()

                        // Reject unspecified endpoints
                        .anyRequest().denyAll()
                )

                // Use JWT Bearer authentication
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
