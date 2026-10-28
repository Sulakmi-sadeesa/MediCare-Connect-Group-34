// The identifier can be either a patient's email address or a staff ID.

package com.medicareconnect.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(

        @NotBlank(message = "Email or Staff ID is required")
        String identifier,

        @NotBlank(message = "Password is required")
        String password

) {
}
