package com.medicareconnect.repository;

import com.medicareconnect.entity.AccountInvitation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AccountInvitationRepository
        extends JpaRepository<AccountInvitation, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT invitation
            FROM AccountInvitation invitation
            WHERE invitation.tokenHash = :tokenHash
            """)
    Optional<AccountInvitation> findByTokenHashForUpdate(
            @Param("tokenHash") String tokenHash
    );
}
