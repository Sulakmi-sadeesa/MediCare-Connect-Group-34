// Used to provide the JWT token and user details to the frontend after a successful login.

package com.medicareconnect.dto;

public record AuthResponse(

        String token,

        Long userId,

        String fullName,

        String role

) {
}
