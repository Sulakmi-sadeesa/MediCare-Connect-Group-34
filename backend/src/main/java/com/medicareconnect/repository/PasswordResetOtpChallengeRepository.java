package com.medicareconnect.repository;

import com.medicareconnect.entity.PasswordResetOtpChallenge;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PasswordResetOtpChallengeRepository
        extends JpaRepository<PasswordResetOtpChallenge, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select challenge
            from PasswordResetOtpChallenge challenge
            join fetch challenge.user
            where challenge.id = :id
            """)
    Optional<PasswordResetOtpChallenge> findByIdForUpdate(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select challenge
            from PasswordResetOtpChallenge challenge
            where challenge.user.id = :userId
              and challenge.consumedAt is null
              and challenge.verifiedAt is null
              and challenge.expiresAt > :now
            order by challenge.createdAt desc
            """)
    List<PasswordResetOtpChallenge> findActiveByUserIdForUpdate(
            @Param("userId") Long userId,
            @Param("now") Instant now
    );

    long countByUser_IdAndCreatedAtAfter(Long userId, Instant createdAt);
}
