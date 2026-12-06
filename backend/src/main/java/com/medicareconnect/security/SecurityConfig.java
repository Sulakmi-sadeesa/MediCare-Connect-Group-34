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

    // Hash passwords using BCrypt
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Create signed JWT tokens
    @Bean
    public JwtEncoder jwtEncoder(
            @Value("${app.jwt.secret}") String secret) {

        validateSecret(secret);

        return new NimbusJwtEncoder(
                new ImmutableSecret<>(
                        secret.getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    // Validate JWT signatures, expiry and issuer
    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${app.jwt.secret}") String secret) {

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
                JwtValidators.createDefaultWithIssuer(
                        JWT_ISSUER
                )
        );

        return decoder;
    }

    // Require a sufficiently long signing secret
    private void validateSecret(String secret) {

        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {

            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // Map JWT roles to Spring Security authorities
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

    // Configure stateless API authorization
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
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

                        // Allow framework error dispatches
                        .dispatcherTypeMatchers(
                                DispatcherType.ERROR
                        ).permitAll()

                        .requestMatchers("/error").permitAll()

                        // Allow patient registration
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register"
                        ).permitAll()

                        // Allow public login
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/staff/login"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/password-reset/request",
                                "/api/auth/staff/password-reset/request",
                                "/api/auth/password-reset/verify",
                                "/api/auth/password-reset/confirm",
                                "/api/auth/password-reset/resend"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/invitations/accept"
                        ).permitAll()

                        // PayHere sends a signed server-to-server callback without a user JWT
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

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/doctors/*/availability"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/availability"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/patient-info"
                        ).hasRole("PATIENT")

                        // Require authentication for password changes
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password",
                                "/api/staff/change-password"
                        ).authenticated()

                        // Restrict administration to admins
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Restrict reception operations
                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Restrict clinical operations
                        .requestMatchers(
                                "/api/clinical/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR"
                        )

                        // Restrict patient profile access
                        .requestMatchers(
                                "/api/patients/me"
                        ).hasRole("PATIENT")

                        // Restrict patient appointment history
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/me"
                        ).hasRole("PATIENT")

                        // Restrict appointment booking
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/appointments"
                        ).hasRole("PATIENT")

                        // Restrict appointment cancellation
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Restrict appointment rescheduling
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Restrict channel status to patients
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/*/channel",
                                "/api/appointments/channel-status"
                        ).hasRole("PATIENT")

                        // Restrict personal healthcare records
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me",
                                "/api/prescriptions/me",
                                "/api/payments/me",
                                "/api/qr/me",
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/*/payhere"
                        ).hasRole("PATIENT")

                        // Allow authorized staff to verify QR codes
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

                        // Restrict patient journey management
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

                        // Restrict departmental reports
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

                        // Restrict diagnostic test worklists to department staff
                        .requestMatchers(
                                "/api/department/test-requests",
                                "/api/department/test-requests/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Restrict medical report uploads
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

                        // Require login for report downloads
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/report-files/*/download"
                        ).authenticated()

                        // Restrict pharmacy operations
                        .requestMatchers(
                                "/api/pharmacy/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "PHARMACIST"
                        )

                        // Require login for receipt downloads
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/receipts/*"
                        ).authenticated()

                        // Deny endpoints without explicit permissions
                        .anyRequest().denyAll()
                )

                // Authenticate requests using Bearer JWT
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
