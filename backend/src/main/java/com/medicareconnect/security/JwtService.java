package com.medicareconnect.security;

import com.medicareconnect.entity.User;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class JwtService {

    private static final String ISSUER = "medicare-connect";

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;
    private final long expirationMs;

    public JwtService(
            JwtEncoder jwtEncoder,
            JwtDecoder jwtDecoder,
            @Value("${app.jwt.expiration-ms:3600000}")
            long expirationMs) {

        if (expirationMs <= 0) {
            throw new IllegalArgumentException(
                    "JWT expiration must be positive"
            );
        }

        this.jwtEncoder = jwtEncoder;
        this.jwtDecoder = jwtDecoder;
        this.expirationMs = expirationMs;
    }

    // Generate a signed token for an authenticated user
    public String generateToken(User user) {

        if (user == null ||
                user.id == null ||
                user.role == null) {

            throw new IllegalArgumentException(
                    "A valid user is required"
            );
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.id.toString())
                .issuedAt(now)
                .expiresAt(
                        now.plusMillis(expirationMs)
                )
                .claim(
                        "roles",
                        List.of(user.role.name())
                )
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        return jwtEncoder.encode(
                JwtEncoderParameters.from(
                        header,
                        claims
                )
        ).getTokenValue();
    }

    // Validate and decode an incoming JWT
    public Jwt validateToken(String token) {

        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException(
                    "JWT token is required"
            );
        }

        Jwt jwt = jwtDecoder.decode(token);

        if (!ISSUER.equals(
                jwt.getIssuer() == null
                        ? null
                        : jwt.getIssuer().toString())) {

            throw new BadJwtException(
                    "Invalid token issuer"
            );
        }

        if (jwt.getExpiresAt() == null ||
                !jwt.getExpiresAt().isAfter(
                        Instant.now())) {

            throw new BadJwtException(
                    "JWT token has expired"
            );
        }

        return jwt;
    }

    // Extract the authenticated user ID
    public Long getUserId(String token) {

        Jwt jwt = validateToken(token);

        try {
            return Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException |
                 NullPointerException exception) {

            throw new BadJwtException(
                    "Invalid JWT subject"
            );
        }
    }

    // Extract the authenticated user's role
    public String getUserRole(String token) {

        Jwt jwt = validateToken(token);

        List<String> roles =
                jwt.getClaimAsStringList("roles");

        if (roles == null || roles.size() != 1) {
            throw new BadJwtException(
                    "JWT must contain one valid role"
            );
        }

        String role = roles.get(0);

        try {
            User.Role.valueOf(role);
        } catch (IllegalArgumentException exception) {
            throw new BadJwtException(
                    "Invalid JWT role"
            );
        }

        return role;
    }
}
