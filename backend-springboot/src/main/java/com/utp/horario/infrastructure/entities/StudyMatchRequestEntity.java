package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "study_match_requests",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_match_requester_target", columnNames = {"requester_code", "target_code"})
        },
        indexes = {
                @Index(name = "idx_match_requester", columnList = "requester_code"),
                @Index(name = "idx_match_target_status", columnList = "target_code, status")
        }
)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudyMatchRequestEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "requester_code", length = 32, nullable = false)
    private String requesterCode;

    @Column(name = "target_code", length = 32, nullable = false)
    private String targetCode;

    @Column(length = 16, nullable = false)
    private String status; // PENDING | ACCEPTED | REJECTED

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;
}
