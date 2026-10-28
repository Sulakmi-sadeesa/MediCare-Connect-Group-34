package com.medicareconnect.security;

import com.medicareconnect.entity.User;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;

    public JwtService(
            JwtEncoder jwtEncoder,
            JwtDecoder jwtDecoder) {

        this.jwtEncoder = jwtEncoder;
        this.jwtDecoder = jwtDecoder;
    }

    // Generate a JWT token for a logged-in user
    public String generateToken(User user) {

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("medicare-connect")
                .subject(user.id.toString())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .claim(
                        "roles",
                        List.of(user.role.name())
                )
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        return jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();
    }

    // Validate and decode a JWT token
    public Jwt validateToken(String token) {
        return jwtDecoder.decode(token);
    }

    // Get user ID from JWT
    public Long getUserId(String token) {

        Jwt jwt = validateToken(token);

        return Long.valueOf(jwt.getSubject());
    }

    // Get user role from JWT
    public String getUserRole(String token) {

        Jwt jwt = validateToken(token);

        List<String> roles = jwt.getClaimAsStringList("roles");

        if (roles == null || roles.isEmpty()) {
            throw new IllegalArgumentException(
                    "JWT token does not contain a role"
            );
        }

        return roles.get(0);
    }
}
