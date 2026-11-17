package com.medicareconnect.service;

import java.time.Instant;

public interface InvitationMailer {

    void sendInvitation(
            String recipient,
            String token,
            Instant expiresAt
    );
}
