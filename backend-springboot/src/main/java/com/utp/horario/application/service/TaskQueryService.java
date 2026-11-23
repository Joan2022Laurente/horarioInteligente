package com.utp.horario.application.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.utp.horario.domain.model.aggregate.TaskSyncItem;
import com.utp.horario.domain.model.repositories.ITaskSyncRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import com.utp.horario.infrastructure.security.CurrentRequestToken;
import com.utp.horario.domain.model.value_objects.UpcomingEvaluationDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * Caso de uso de consulta de tareas (Get Student Tasks Use Case).
 *
 * <p>Canaliza por la Aplicación toda lectura de tareas del estudiante: Read Model
 * local, degradación honesta a la pasarela cuando no existe copia local, y
 * consultas de actividades, detalle y evaluaciones próximas oficiales. La regla
 * de direcciones DDD exige interfaces ➜ application ➜ dominio, nunca el salto
 * directo del controlador hacia el puerto de dominio.</p>
 *
 * <p>Regla de honestidad de datos: si ni el Read Model ni la pasarela entregan
 * tareas, se responde la lista local (posiblemente vacía) — nunca se inventan
 * tareas sintéticas.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskQueryService {

    private final ITaskSyncRepository taskRepository;
    private final IUtpPortalGateway utpPortalGateway;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private CurrentRequestToken currentRequestToken;

    /**
     * Read Model local: tareas ya sincronizadas para ese estudiante.
     * Sin identidad legítima no hay datos propios: lista vacía.
     */
    public List<TaskSyncItem> getTasksForStudent(String studentId) {
        if (studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            return List.of();
        }
        return taskRepository.findByStudentId(studentId);
    }

    /**
     * Tareas con degradación honesta: primero el Read Model local; solo si está
     * vacío y existe sesión legítima consulta la pasarela (evaluaciones próximas
     * oficiales) y las mapea a agregados de tarea. Acepta el token ya resuelto
     * desde el transport (parámetro o encabezado Authorization) y añade el fallback
     * del token de sesión registrado para el estudiante.
     */
    public List<TaskSyncItem> getTasksWithPortalFallback(String studentId, String resolvedToken) {
        List<TaskSyncItem> tasks = getTasksForStudent(studentId);
        if (tasks != null && !tasks.isEmpty()) {
            return tasks;
        }
        String effectiveToken = effectiveSessionToken(studentId, resolvedToken);
        if (effectiveToken == null || effectiveToken.isBlank()) {
            return tasks;
        }
        List<UpcomingEvaluationDto> upcoming = utpPortalGateway.fetchUpcomingEvaluations(effectiveToken, 15);
        if (upcoming == null || upcoming.isEmpty()) {
            log.warn("[TaskQueryService] ⚠️ Sin copia local ni datos oficiales del portal para [{}]", studentId);
            return tasks;
        }
        return upcoming.stream().map(TaskQueryService::toTaskSyncItem).toList();
    }

    /** Actividades oficiales filtradas por intervalo/semana/estado/formato de calificación. */
    public List<TaskSyncItem> getActivities(String studentId, String resolvedToken,
                                            String intervalMode, Integer week,
                                            String status, Boolean onlyGraded, String type) {
        // Lectura local-first (vista HOY): si MySQL ya tiene actividades del
        // estudiante sincronizadas hoy y cubre la semana pedida, se filtran en
        // memoria (Read Model) y se sirven en milisegundos, sin scraping externo.
        // Los filtros finos (status/onlyGraded/type) conservan la semántica de la
        // pasarela, así que solo el patrón week+otros-nulos accede al Read Model.
        if (studentId != null && !studentId.isBlank() && status == null && onlyGraded == null && type == null && intervalMode == null) {
            List<TaskSyncItem> syncedToday = taskRepository.findByStudentIdSyncedSince(studentId, LocalDate.now());
            List<TaskSyncItem> weekRows = week == null
                    ? syncedToday
                    : syncedToday.stream().filter(task -> week.equals(task.getWeek())).toList();
            if (!weekRows.isEmpty()) {
                log.info("[TaskQueryService] ⚡ Local-first Read Model: {} actividad(es) servidas de MySQL para [{}] semana {}",
                        weekRows.size(), studentId, week);
                return weekRows;
            }
            // Ventana de semana no cubierta por la vigencia del día: refetch remoto.
        }

        List<TaskSyncItem> remote = utpPortalGateway.fetchActivities(
                effectiveSessionToken(studentId, resolvedToken),
                intervalMode, week, status, onlyGraded, type);
        persistActivities(studentId, remote);
        return remote;
    }

    /**
     * Persistencia de la respuesta oficial de la pasarela: estampa la vigencia del
     * día vía mapper y aísla las filas por estudiante.Las lecturas posteriores del
     * día se resuelven desde MySQL en milisegundos.
     */
    private void persistActivities(String studentId, List<TaskSyncItem> remote) {
        if (remote == null || remote.isEmpty()
                || studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            return;
        }
        try {
            remote.forEach(task -> task.setStudentId(studentId));
            taskRepository.saveAll(remote);
            log.info("[TaskQueryService] 💾 {} actividad(es) oficiales persistidas para [{}] — lecturas posteriores serán local-first",
                    remote.size(), studentId);
        } catch (Exception e) {
            log.warn("[TaskQueryService] ⚠️ No se pudo persistir en caché local-first (se devolverán datos remotos legítimos): {}", e.getMessage());
        }
    }

    /** Detalle oficial de una actividad/entrega; {@code null} = MISS (el cliente responde 404). */
    public JsonNode getTaskDetail(String studentId, String resolvedToken, String sectionId, String activityId) {
        return utpPortalGateway.fetchTaskDetail(
                effectiveSessionToken(studentId, resolvedToken), sectionId, activityId);
    }

    /** Evaluaciones próximas oficiales publicadas en el portal, sin copia local. */
    public List<UpcomingEvaluationDto> getUpcomingEvaluations(String studentId, String resolvedToken, int limit) {
        return utpPortalGateway.fetchUpcomingEvaluations(
                effectiveSessionToken(studentId, resolvedToken), limit);
    }

    /**
     * Resolución de sesión: el token del transport manda (ya resuelto por la capa
     * interfaces desde parámetro o encabezado); si no hay, se consulta el token de
     * sesión registrado para ese estudiante.
     */
    private String effectiveSessionToken(String studentId, String resolvedToken) {
        if (resolvedToken != null && !resolvedToken.isBlank()) {
            return resolvedToken;
        }
        // El token se toma del request actual; nunca de un registro global por alumno.
        if (currentRequestToken != null) {
            return currentRequestToken.bearerToken();
        }
        return null;
    }

    /**
     * Mapeo de la evaluación oficial del portal ➜ agregado de tarea del usuario.
     * Se conservan TODOS los campos institucionales disponibles (incluidos
     * evaluationSystem, courseCode, fecha de entrega y calificación) para que la
     * correlación con el sílabo no dependa de datos ausentes.
     */
    private static TaskSyncItem toTaskSyncItem(UpcomingEvaluationDto u) {
        String institutionalCourseCode = u.courseId();
        return TaskSyncItem.builder()
                .id(u.id() != null && !u.id().isBlank() ? u.id() : u.activityId())
                .courseName(u.courseName())
                .courseCode(institutionalCourseCode)
                .courseId(institutionalCourseCode)
                .sectionId(u.sectionId())
                .homeworkId(u.activityId())
                .title(u.title())
                .type(u.activityType())
                .week(u.weekNumber())
                .homeworkStatus(u.studentStatus() != null && !u.studentStatus().isBlank() ? u.studentStatus() : "PENDING")
                .assignmentProgress("IN_PROGRESS")
                .dueDate(parseDueDate(u.finishAt() != null && !u.finishAt().isBlank() ? u.finishAt() : u.startAt()))
                .isDelivered("DELIVERED".equalsIgnoreCase(u.studentStatus()) || "SUBMITTED".equalsIgnoreCase(u.studentStatus()))
                .isQualified(u.isQualified())
                .evaluationSystem(u.evaluationSystem())
                .classificationCategory(u.classificationCategory())
                .urgency(u.urgency())
                .daysRemaining(u.daysRemaining())
                .build();
    }

    /** Parsea la fecha de entrega oficial sin inventar un valor por defecto. */
    private static LocalDateTime parseDueDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String value = raw.trim();
        try {
            return LocalDateTime.parse(value);
        } catch (Exception ignored) {
            // se prueba con offset
        }
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (Exception ignored) {
            return null; // ausencia explícita, nunca una fecha fabricada
        }
    }
}
