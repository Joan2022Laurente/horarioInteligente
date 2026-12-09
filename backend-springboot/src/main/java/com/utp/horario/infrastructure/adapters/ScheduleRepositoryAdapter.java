package com.utp.horario.infrastructure.adapters;

import com.utp.horario.application.service.TelemetryService;
import com.utp.horario.domain.model.repositories.IScheduleRepository;
import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import com.utp.horario.infrastructure.entities.ScheduleSessionEntity;
import com.utp.horario.infrastructure.entities.StudentScheduleEntity;
import com.utp.horario.infrastructure.mappers.ScheduleMapper;
import com.utp.horario.infrastructure.repositories.JPAScheduleRepository;
import com.utp.horario.infrastructure.repositories.ScheduleSessionJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Adaptador de persistencia para horarios bajo la Fase de Normalización.
 *
 * <p>El guardado es un REPLAZO POR INSTANTÁNEA sobre la misma fila raíz: el
 * calendario plano del snapshot anterior se borra masivamente por la FK
 * redundante {@code schedule_id}, el catálogo anterior se elimina vía
 * {@code orphanRemoval} (sus sesiones ya no existen) y el grafo nuevo se inserta
 * en cascada. La reconstrucción de lectura evita el N+1: catálogo con
 * {@code JOIN FETCH} + calendario plano con una consulta indexada extra.</p>
 *
 * <p>Cada escritura se delimita en UNA transacción por {@link ScheduleSnapshotTransaction}
 * (auditoría de cierre 0.9): el fallo intermedio ejecuta rollback completo y no
 * deja cursos ni sesiones huérfanas; el catch preserva el plan B de degradación
 * elegante porque la transacción vive y muere dentro de esa frontera.</p>
 */
@Slf4j
@Repository
public class ScheduleRepositoryAdapter implements IScheduleRepository {

    private final JPAScheduleRepository jpa;
    private final ScheduleSessionJpaRepository sessionJpa;
    private final ScheduleMapper mapper;
    private final ScheduleSnapshotTransaction snapshotTx;
    private final ConcurrentHashMap<String, ScheduleInterval> l1Cache = new ConcurrentHashMap<>();

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private TelemetryService telemetryService;

    public ScheduleRepositoryAdapter(JPAScheduleRepository jpa,
                                     ScheduleSessionJpaRepository sessionJpa,
                                     ScheduleMapper mapper,
                                     ScheduleSnapshotTransaction snapshotTx) {
        this.jpa = jpa;
        this.sessionJpa = sessionJpa;
        this.mapper = mapper;
        this.snapshotTx = snapshotTx;
    }

    @Override
    public ScheduleInterval save(String studentId, ScheduleInterval schedule) {
        if (schedule == null) return null;
        String periodName = schedule.getPeriodName() != null ? schedule.getPeriodName().trim() : "";
        if (periodName.isBlank()) {
            throw new IllegalArgumentException("No se puede guardar un horario sin periodo académico válido para el alumno [" + studentId + "]");
        }
        String key = studentId + ":" + periodName;
        if (schedule.getEnrichmentStatus() == EnrichmentStatus.COMPLETE) {
            l1Cache.put(key, schedule);
        } else {
            l1Cache.remove(key);
        }

        try {
            StudentScheduleEntity fresh = mapper.toEntity(studentId, schedule);
            List<ScheduleSessionEntity> orphanRows = mapper.toOrphanSessionRows(fresh, schedule);
            // Identidad del periodo: primero el rango de fechas (estable ante variantes de
            // nombre PAO); el nombre solo es respaldo para filas legacy sin fechas.
            Optional<StudentScheduleEntity> existing = Optional.empty();
            if (schedule.getStartDate() != null && schedule.getEndDate() != null) {
                existing = jpa.findByStudentCodeAndStartDateAndEndDateWithCourses(
                        studentId, schedule.getStartDate(), schedule.getEndDate());
            }
            if (existing.isEmpty()) {
                existing = jpa.findByStudentCodeAndPeriodNameWithCourses(studentId, periodName);
            }

            if (existing.isPresent()) {
                snapshotTx.replaceSnapshot(existing.get(), fresh, orphanRows);
            } else {
                snapshotTx.insertSnapshot(fresh, orphanRows);
            }
            log.info("Horario persistido en base de datos para alumno [{}] periodo [{}]", studentId, periodName);

            Optional<StudentScheduleEntity> reloaded = jpa.findByStudentCodeAndPeriodNameWithCourses(studentId, periodName);
            if (reloaded.isPresent()) {
                ScheduleInterval savedDomain = mapper.toDomain(reloaded.get(), sessionJpa.findAllByScheduleId(reloaded.get().getId()));
                if (savedDomain != null) {
                    if (savedDomain.getEnrichmentStatus() == EnrichmentStatus.COMPLETE) {
                        l1Cache.put(key, savedDomain);
                    }
                    deleteOverlappingSiblings(studentId, reloaded.get());
                    return savedDomain;
                }
            }
            return schedule;
        } catch (Exception e) {
            log.error("No se pudo persistir en base de datos el horario de [{}]: {}", studentId, e.getMessage(), e);
            if (telemetryService != null) {
                telemetryService.recordExceptionAsync(
                        studentId, "SCHEDULE_SYNC", 500, "ScheduleRepositoryAdapter.save", e);
            }
            throw new IllegalStateException(
                    "No se pudo persistir en base de datos el horario de [" + studentId + "]: " + e.getMessage(), e);
        }
    }

    @Override
    public ScheduleInterval save(ScheduleInterval schedule) {
        return save("default", schedule);
    }

    /**
     * Tras persistir un snapshot, elimina filas hermanas del mismo alumno cuyos rangos se
     * solapan con el recién guardado (duplicados históricos por variantes de nombre de
     * periodo, p. ej. una fila futura vacía junto a la vigente). Los periodos legítimos
     * no solapados se conservan. Un fallo de limpieza no invalida el snapshot ya guardado:
     * se registra y la fila sobrante queda para la siguiente sincronización.
     */
    private void deleteOverlappingSiblings(String studentId, StudentScheduleEntity saved) {
        if (saved == null || saved.getStartDate() == null || saved.getEndDate() == null) {
            return;
        }
        try {
            for (StudentScheduleEntity other : jpa.findAllByStudentCode(studentId)) {
                if (other.getId() == null || other.getId().equals(saved.getId())) continue;
                boolean overlaps = other.getStartDate() != null && other.getEndDate() != null
                        && !other.getStartDate().isAfter(saved.getEndDate())
                        && !saved.getStartDate().isAfter(other.getEndDate());
                boolean sameNameLegacy = other.getStartDate() == null
                        && other.getPeriodName() != null
                        && other.getPeriodName().equals(saved.getPeriodName());
                if (overlaps || sameNameLegacy) {
                    snapshotTx.deleteSnapshotById(other.getId());
                    l1Cache.remove(studentId + ":" + other.getPeriodName());
                    log.info("Fila de horario solapada eliminada para [{}] periodo [{}] (se conserva [{}])",
                            studentId, other.getPeriodName(), saved.getPeriodName());
                }
            }
        } catch (Exception e) {
            log.error("No se pudieron limpiar filas de horario solapadas de [{}]: {}", studentId, e.getMessage(), e);
        }
    }

    /**
     * Caché persistida vigente: valida la marca {@code lastSyncedDate} de la fila
     * raíz en base de datos. Contrasta con la lectura habitual: la cache L1 en
     * memoria NO participa aquí porque no porta la marca de sincronización y
     * podría servir un snapshot vencido como fresco.
     */
    @Override
    public Optional<ScheduleInterval> findByStudentIdAndPeriodSyncedSince(String studentId, String period, LocalDate minSyncDate) {
        // ERR-01: los errores de BD se propagan; Optional.empty() significa únicamente
        // "sin fila persistida", nunca un fallo técnico disfrazado de ausencia de datos.
        if (period == null || period.isBlank()) {
            return jpa.findLatestByStudentCodeWithCourses(studentId).stream()
                    .filter(root -> root.getLastSyncedDate() != null
                            && !root.getLastSyncedDate().isBefore(minSyncDate))
                    .findFirst()
                    .map(root -> mapper.toDomain(root, sessionJpa.findAllByScheduleId(root.getId())));
        }
        String periodName = period.trim();
        Optional<StudentScheduleEntity> entityOpt = jpa.findByStudentCodeAndPeriodNameWithCourses(studentId, periodName);
        if (entityOpt.isEmpty()) {
            List<StudentScheduleEntity> latest = jpa.findLatestByStudentCodeWithCourses(studentId);
            for (StudentScheduleEntity s : latest) {
                if (s.getPeriodName() != null && (s.getPeriodName().contains(periodName) || periodName.contains(s.getPeriodName()))) {
                    entityOpt = Optional.of(s);
                    break;
                }
            }
        }

        Optional<ScheduleInterval> fresh = entityOpt
                .filter(root -> root.getLastSyncedDate() != null
                        && !root.getLastSyncedDate().isBefore(minSyncDate))
                .map(root -> mapper.toDomain(root, sessionJpa.findAllByScheduleId(root.getId())));
        fresh.ifPresent(interval -> l1Cache.put(studentId + ":" + periodName, interval));
        return fresh;
    }

    @Override
    public Optional<ScheduleInterval> findByStudentIdAndPeriod(String studentId, String period) {
        // ERR-01: los errores de BD se propagan (sin catch que los convierta en ausencia).
        if (period == null || period.isBlank()) {
            return jpa.findLatestByStudentCodeWithCourses(studentId).stream()
                    .findFirst()
                    .map(root -> mapper.toDomain(root, sessionJpa.findAllByScheduleId(root.getId())));
        }
        String periodName = period.trim();
        String key = studentId + ":" + periodName;

        ScheduleInterval cached = l1Cache.get(key);
        if (cached != null) {
            return Optional.of(cached);
        }

        Optional<StudentScheduleEntity> entityOpt =
                jpa.findByStudentCodeAndPeriodNameWithCourses(studentId, periodName);
        if (entityOpt.isEmpty()) {
            List<StudentScheduleEntity> latest = jpa.findLatestByStudentCodeWithCourses(studentId);
            for (StudentScheduleEntity s : latest) {
                if (s.getPeriodName() != null && (s.getPeriodName().contains(periodName) || periodName.contains(s.getPeriodName()))) {
                    entityOpt = Optional.of(s);
                    break;
                }
            }
        }
        if (entityOpt.isPresent()) {
            StudentScheduleEntity root = entityOpt.get();
            ScheduleInterval interval = mapper.toDomain(root, sessionJpa.findAllByScheduleId(root.getId()));
            if (interval != null) {
                if (interval.getEnrichmentStatus() == EnrichmentStatus.COMPLETE) {
                    l1Cache.put(key, interval);
                }
                return Optional.of(interval);
            }
        }

        return Optional.empty();
    }

    @Override
    public Optional<ScheduleInterval> findById(String id) {
        return jpa.findWithCoursesById(id)
                .map(root -> mapper.toDomain(root, sessionJpa.findAllByScheduleId(root.getId())));
    }

    @Override
    public ScheduleInterval update(ScheduleInterval scheduleInterval) {
        return save(scheduleInterval);
    }

    @Override
    public List<ScheduleInterval> list() {
        List<StudentScheduleEntity> roots = jpa.findAllWithCourses();
        if (roots.isEmpty()) return List.of();

        // Un solo round-trip extra para TODO el calendario (sin N+1 por horario).
        Map<String, List<ScheduleSessionEntity>> sessionsBySchedule = sessionJpa.findAll().stream()
                .filter(session -> session.getScheduleId() != null)
                .collect(Collectors.groupingBy(ScheduleSessionEntity::getScheduleId));

        return roots.stream()
                .map(root -> mapper.toDomain(root, sessionsBySchedule.getOrDefault(root.getId(), List.of())))
                .toList();
    }

    /**
     * Eliminación atómica: calendario + raíz en UNA transacción; un fallo intermedio
     * deja el horario íntegro en vez de una raíz sin calendario.
     */
    @Override
    public Boolean delete(String id) {
        if (jpa.existsById(id)) {
            snapshotTx.deleteSnapshotById(id);
            return true;
        }
        return false;
    }
}
