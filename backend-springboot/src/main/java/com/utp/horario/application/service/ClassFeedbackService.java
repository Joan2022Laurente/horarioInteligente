package com.utp.horario.application.service;

import com.utp.horario.infrastructure.entities.ClassFeedbackEntity;
import com.utp.horario.infrastructure.repositories.JPAClassFeedbackRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

/** Feedback por clase del propio alumno; upsert por (alumno, curso, semana). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClassFeedbackService {

    private final JPAClassFeedbackRepository repository;

    @Transactional
    public ClassFeedbackEntity recordFeedback(String studentCode, String courseCode, int weekNumber, boolean understood) {
        if (studentCode == null || studentCode.isBlank()) {
            throw new IllegalArgumentException("Identidad del estudiante no disponible.");
        }
        if (courseCode == null || courseCode.isBlank()) {
            throw new IllegalArgumentException("El código del curso es obligatorio.");
        }
        if (weekNumber < 1 || weekNumber > 30) {
            throw new IllegalArgumentException("La semana debe estar entre 1 y 30.");
        }
        String code = studentCode.trim().toUpperCase();
        String course = courseCode.trim();
        LocalDateTime now = LocalDateTime.now();
        ClassFeedbackEntity entity = repository
                .findByStudentCodeAndCourseCodeAndWeekNumber(code, course, weekNumber)
                .orElseGet(() -> ClassFeedbackEntity.builder()
                        .id(UUID.randomUUID().toString())
                        .studentCode(code)
                        .courseCode(course)
                        .weekNumber(weekNumber)
                        .createdAt(now)
                        .build());
        entity.setUnderstood(understood);
        entity.setUpdatedAt(now);
        return repository.save(entity);
    }

    public Optional<ClassFeedbackEntity> getOwnFeedback(String studentCode, String courseCode, int weekNumber) {
        if (studentCode == null || studentCode.isBlank() || courseCode == null || courseCode.isBlank() || weekNumber < 1) {
            return Optional.empty();
        }
        return repository.findByStudentCodeAndCourseCodeAndWeekNumber(
                studentCode.trim().toUpperCase(), courseCode.trim(), weekNumber);
    }
}
