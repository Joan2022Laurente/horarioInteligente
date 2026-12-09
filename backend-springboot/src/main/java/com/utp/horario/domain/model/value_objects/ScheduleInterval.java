package com.utp.horario.domain.model.value_objects;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class ScheduleInterval {
    private String id;

    @JsonAlias({"period_name", "periodName"})
    private String periodName;

    /** Código canónico del periodo en PAO (ej. "2263"). Identidad estable; el nombre es solo etiqueta. */
    @JsonAlias({"period_code", "periodCode"})
    private String periodCode;

    @JsonAlias({"week_number", "weekNumber"})
    private Integer weekNumber;

    @JsonAlias({"total_weeks", "totalWeeks"})
    private Integer totalWeeks;

    private LocalDate startDate;
    private LocalDate endDate;
    private List<Course> courses;

    @JsonAlias({"sessions", "classes"})
    private List<ClassSession> classes;

    @JsonAlias({"enrichment_status", "enrichmentStatus"})
    @Builder.Default
    private EnrichmentStatus enrichmentStatus = EnrichmentStatus.PARTIAL;

    private DataSource source;
    private Freshness freshness;
    private LocalDate snapshotDate;

    public EnrichmentStatus getEnrichmentStatus() {
        return enrichmentStatus != null ? enrichmentStatus : EnrichmentStatus.PARTIAL;
    }

    public ScheduleInterval withProvenance(DataSource source, Freshness freshness) {
        return this.toBuilder()
                .source(source)
                .freshness(freshness)
                .build();
    }

    public ScheduleInterval withProvenance(DataSource source, Freshness freshness, LocalDate snapshotDate) {
        return this.toBuilder()
                .source(source)
                .freshness(freshness)
                .snapshotDate(snapshotDate)
                .build();
    }
}
