package com.medicareconnect.controller;

import com.medicareconnect.service.AccountInvitationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth/invitations")
public class AccountInvitationController {

    private final AccountInvitationService invitations;

    public AccountInvitationController(
            AccountInvitationService invitations
    ) {
        this.invitations = invitations;
    }

    public record AcceptRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 12, max = 128) String password
    ) {}

    public record AcceptResponse(
            String role,
            String staffId,
            String message
    ) {}

    @PostMapping("/accept")
    public ResponseEntity<AcceptResponse> accept(
            @Valid @RequestBody AcceptRequest request
    ) {
        AccountInvitationService.AcceptedInvitation accepted =
                invitations.acceptInvitation(
                        request.token(),
                        request.password()
                );
        return ResponseEntity.ok(new AcceptResponse(
                accepted.role(),
                accepted.staffId(),
                "Account setup completed. You can now sign in."
        ));
    }
}
