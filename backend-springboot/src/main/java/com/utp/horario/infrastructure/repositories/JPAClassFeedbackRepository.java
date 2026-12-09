package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.ClassFeedbackEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface JPAClassFeedbackRepository extends JpaRepository<ClassFeedbackEntity, String> {

    Optional<ClassFeedbackEntity> findByStudentCodeAndCourseCodeAndWeekNumber(
            String studentCode, String courseCode, int weekNumber);
}
