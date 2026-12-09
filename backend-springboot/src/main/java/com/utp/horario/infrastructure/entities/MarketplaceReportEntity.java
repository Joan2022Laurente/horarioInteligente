package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** Reporte de un alumno sobre una publicación del Marketplace (moderación admin). */
@Entity
@Table(name = "marketplace_reports", indexes = {
        @Index(name = "idx_marketplace_reports_item", columnList = "item_id"),
        @Index(name = "idx_marketplace_reports_created", columnList = "created_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarketplaceReportEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "item_id", length = 64, nullable = false)
    private String itemId;

    @Column(name = "reporter_code", length = 32, nullable = false)
    private String reporterCode;

    @Column(length = 48, nullable = false)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String detail;

    @Column(length = 16, nullable = false)
    private String status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
