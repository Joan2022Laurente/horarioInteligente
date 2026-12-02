package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.TelemetryEventEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface TelemetryEventJpaRepository extends JpaRepository<TelemetryEventEntity, Long> {

    List<TelemetryEventEntity> findByOrderByCreatedAtDesc(Pageable pageable);

    List<TelemetryEventEntity> findByCreatedAtAfterOrderByCreatedAtDesc(LocalDateTime since);

    List<TelemetryEventEntity> findByFlowOrderByCreatedAtDesc(String flow, Pageable pageable);

    List<TelemetryEventEntity> findByStudentCodeOrderByCreatedAtDesc(String studentCode, Pageable pageable);

    List<TelemetryEventEntity> findByFlowAndStudentCodeOrderByCreatedAtDesc(
            String flow, String studentCode, Pageable pageable);
}
