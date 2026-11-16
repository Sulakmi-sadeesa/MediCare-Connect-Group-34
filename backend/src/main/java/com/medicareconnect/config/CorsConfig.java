package com.medicareconnect.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class CorsConfig {

    private final String patientOrigin;
    private final String staffOrigin;

    public CorsConfig(
            @Value("${app.cors.patient-origin}")
            String patientOrigin,

            @Value("${app.cors.staff-origin}")
            String staffOrigin
    ) {
        this.patientOrigin = patientOrigin;
        this.staffOrigin = staffOrigin;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config =
                new CorsConfiguration();

        List<String> allowedOrigins = Arrays.asList(
                patientOrigin,
                staffOrigin
        );

        config.setAllowedOrigins(allowedOrigins);

        config.setAllowedMethods(
                Arrays.asList(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
        );

        config.setAllowedHeaders(
                Arrays.asList(
                        "Authorization",
                        "Content-Type",
                        "Accept"
                )
        );

        config.setExposedHeaders(
                List.of("Content-Disposition")
        );

        config.setAllowCredentials(false);

        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/api/**",
                config
        );

        return source;
    }
}
