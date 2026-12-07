package com.medicareconnect.security;

import com.medicareconnect.entity.User;
import com.medicareconnect.repository.UserRepository;
import com.medicareconnect.repository.StaffRepository;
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

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Configuration
public class SecurityConfig {

    private static final String JWT_ISSUER =
            "medicare-connect";

    // Password encoder

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }

    // JWT encoder

    @Bean
    public JwtEncoder jwtEncoder(
            @Value("${app.jwt.secret}") String secret
    ) {

        validateSecret(secret);

        return new NimbusJwtEncoder(
                new ImmutableSecret<>(
                        secret.getBytes(
                                StandardCharsets.UTF_8
                        )
                )
        );
    }

    // JWT decoder

    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${app.jwt.secret}") String secret,
            UserRepository userRepository,
            StaffRepository staffRepository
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

        OAuth2TokenValidator<Jwt> defaultValidator =
                JwtValidators.createDefaultWithIssuer(
                        JWT_ISSUER
                );

        OAuth2TokenValidator<Jwt> accountValidator =
                jwt -> validateAccount(
                        jwt,
                        userRepository,
                        staffRepository
                );

        decoder.setJwtValidator(
                new DelegatingOAuth2TokenValidator<>(
                        defaultValidator,
                        accountValidator
                )
        );

        return decoder;
    }

    // Validate account access

    private OAuth2TokenValidatorResult validateAccount(
            Jwt jwt,
            UserRepository userRepository,
            StaffRepository staffRepository
    ) {

        Long userId;

        try {

            userId = Long.valueOf(jwt.getSubject());

        } catch (NumberFormatException |
                 NullPointerException exception) {

            return invalidToken(
                    "Invalid user account"
            );
        }

        User user = userRepository.findById(userId)
                .orElse(null);

        if (user == null) {

            return invalidToken(
                    "User account does not exist"
            );
        }

        if (!Boolean.TRUE.equals(user.enabled)) {

            return invalidToken(
                    "This account has been disabled"
            );
        }

        if (user.role == null) {

            return invalidToken(
                    "Invalid account role"
            );
        }

        List<String> tokenRoles =
                jwt.getClaimAsStringList("roles");

        if (tokenRoles == null ||
                tokenRoles.size() != 1 ||
                !tokenRoles.contains(user.role.name())) {

            return invalidToken(
                    "Account permissions have changed. Please login again."
            );
        }

        // Validate staff account status

        if (user.role != User.Role.PATIENT) {

            var staffProfile = staffRepository
                    .findByUserId(userId)
                    .orElse(null);

            if (staffProfile != null) {

                if (staffProfile.archived) {

                    return invalidToken(
                            "Former staff accounts cannot access the system"
                    );
                }

                if (!staffProfile.active) {

                    return invalidToken(
                            "This staff account is inactive"
                    );
                }
            }
        }

        return OAuth2TokenValidatorResult.success();
    }

    // Invalid token response

    private OAuth2TokenValidatorResult invalidToken(
            String message
    ) {

        return OAuth2TokenValidatorResult.failure(
                new OAuth2Error(
                        "invalid_token",
                        message,
                        null
                )
        );
    }

    // JWT secret validation

    private void validateSecret(String secret) {

        if (secret == null ||
                secret.getBytes(
                        StandardCharsets.UTF_8
                ).length < 32) {

            throw new IllegalArgumentException(
                    "JWT_SECRET must be at least 32 bytes"
            );
        }
    }

    // JWT role configuration

    @Bean
    public JwtAuthenticationConverter
    jwtAuthenticationConverter() {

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

    // Security filter chain

    @Bean
    public SecurityFilterChain securityFilterChain(

            HttpSecurity http,

            CorsConfigurationSource
                    corsConfigurationSource,

            JwtAuthenticationConverter
                    jwtAuthenticationConverter

    ) throws Exception {

        http

                // Disable CSRF for stateless REST APIs

                .csrf(csrf -> csrf.disable())

                // Enable CORS

                .cors(cors ->
                        cors.configurationSource(
                                corsConfigurationSource
                        )
                )

                // Stateless JWT authentication

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Framework error handling

                        .dispatcherTypeMatchers(
                                DispatcherType.ERROR
                        ).permitAll()

                        .requestMatchers(
                                "/error"
                        ).permitAll()

                        // Patient registration

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register"
                        ).permitAll()

                        // Patient and staff login

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/staff/login"
                        ).permitAll()

                        // Patient email OTP password reset

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/forgot-password",
                                "/api/auth/verify-reset-otp",
                                "/api/auth/reset-password"
                        ).permitAll()

                        // Staff password recovery

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/staff/password-reset/request",
                                "/api/auth/password-reset/verify",
                                "/api/auth/password-reset/confirm",
                                "/api/auth/password-reset/resend"
                        ).permitAll()

                        // Account invitations

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/invitations/accept"
                        ).permitAll()

                        // PayHere payment callback

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/payhere/notify"
                        ).permitAll()

                        // Doctor profile

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/doctors/me"
                        ).hasRole("DOCTOR")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/doctors/me"
                        ).hasRole("DOCTOR")

                        // Public doctor information

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health",
                                "/api/doctors/**"
                        ).permitAll()

                        // Doctor availability

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/doctors/*/availability"
                        ).permitAll()

                        // AI assistant availability

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/availability"
                        ).permitAll()

                        // AI assistant patient information

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assistant/patient-info"
                        ).hasRole("PATIENT")

                        // Change password

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/change-password",
                                "/api/staff/change-password"
                        ).authenticated()

                        // Admin module

                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // Receptionist module

                        .requestMatchers(
                                "/api/reception/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "RECEPTIONIST"
                        )

                        // Doctor module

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

                        // Appointment cancellation

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/cancel"
                        ).hasRole("PATIENT")

                        // Appointment rescheduling

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/appointments/*/reschedule"
                        ).hasRole("PATIENT")

                        // Channel status

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/appointments/*/channel",
                                "/api/appointments/channel-status"
                        ).hasRole("PATIENT")

                        // Patient healthcare records

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reports/me",
                                "/api/prescriptions/me",
                                "/api/payments/me",
                                "/api/qr/me",
                                "/api/patients/journey/me"
                        ).hasRole("PATIENT")

                        // Patient payments

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/*/payhere"
                        ).hasRole("PATIENT")

                        // Staff QR scanner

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

                        // Department reports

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

                        // Diagnostic test worklist

                        .requestMatchers(
                                "/api/department/test-requests",
                                "/api/department/test-requests/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "LAB",
                                "XRAY",
                                "SCAN"
                        )

                        // Medical report upload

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

                        // Medical report download

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/report-files/*/download"
                        ).authenticated()

                        // Pharmacy module

                        .requestMatchers(
                                "/api/pharmacy/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "PHARMACIST"
                        )

                        // Receipt download

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/receipts/*"
                        ).authenticated()

                        .requestMatchers(
                                "/api/staff/profile",
                                "/api/staff/profile/**"
                                
                        ).hasAnyRole(
                                "ADMIN",
                                "DOCTOR",
                                "RECEPTIONIST",
                                "PHARMACIST",
                                "LAB",
                                "XRAY",
                                "SCAN"
)
                        // Deny unauthorized endpoints

                        .anyRequest().denyAll()
                )

                // JWT authentication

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