package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tasks")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskSyncEntity {
    @Id
    private String id;
    private String studentId;
    private String courseName;
    private String courseCode;
    private String sectionId;
    private String homeworkId;
    @Column(columnDefinition = "TEXT")
    private String title;
    private String type;
    private Integer week;
    private String homeworkStatus;
    private String assignmentProgress;
    private LocalDateTime dueDate;
    private LocalDateTime deliveredDate;
    private Double maxScore;
    private Double score;
    private Boolean isDelivered;

    /** Marca de vigencia del Read Model: día de la última sincronización oficial de la fila. */
    private LocalDate lastSyncedDate;

    // Campos de correlación con el sílabo oficial
    private String evaluationType;
    private Integer weightPercent;
    @Column(columnDefinition = "TEXT")
    private String evaluationDescription;
    private Integer syllabusWeek;
    @Column(columnDefinition = "TEXT")
    private String syllabusUnit;
    @Column(columnDefinition = "TEXT")
    private String syllabusTopic;
    private Boolean isSyllabusMatched;
    @Column(columnDefinition = "TEXT")
    private String syllabusUrl;
    @Column(columnDefinition = "TEXT")
    private String syllabusMarkdownUrl;
}

