package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Feedback rápido por clase/sesión: un alumno registra si entendió el tema
 * de una semana de un curso. Único por (alumno, curso, semana): reenviar
 * actualiza la respuesta previa.
 */
@Entity
@Table(name = "class_feedback", uniqueConstraints = @UniqueConstraint(
        name = "uk_class_feedback_student_course_week",
        columnNames = {"student_code", "course_code", "week_number"}))
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClassFeedbackEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "student_code", length = 32, nullable = false)
    private String studentCode;

    @Column(name = "course_code", length = 64, nullable = false)
    private String courseCode;

    @Column(name = "week_number", nullable = false)
    private int weekNumber;

    @Column(nullable = false)
    private boolean understood;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
