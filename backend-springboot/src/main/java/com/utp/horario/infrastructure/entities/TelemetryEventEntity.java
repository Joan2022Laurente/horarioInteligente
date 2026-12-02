package com.utp.horario.infrastructure.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "app_telemetry_events",
        indexes = {
                @Index(name = "idx_telemetry_created_at", columnList = "created_at"),
                @Index(name = "idx_telemetry_flow", columnList = "flow"),
                @Index(name = "idx_telemetry_student_code", columnList = "student_code")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TelemetryEventEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_code", length = 64)
    private String studentCode;

    @Column(name = "flow", nullable = false, length = 48)
    private String flow;

    @Column(name = "severity", nullable = false, length = 16)
    private String severity;

    @Column(name = "http_status")
    private Integer httpStatus;

    @Column(name = "exception_type", length = 120)
    private String exceptionType;

    @Column(name = "endpoint", length = 200)
    private String endpoint;

    @Column(name = "message", columnDefinition = "TEXT")
    private String message;

    @Column(name = "detail", columnDefinition = "TEXT")
    private String detail;

    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
