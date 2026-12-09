package com.utp.horario.infrastructure.mappers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.value_objects.ClassSession;
import com.utp.horario.domain.model.value_objects.Course;
import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import com.utp.horario.infrastructure.entities.ScheduleCourseEntity;
import com.utp.horario.infrastructure.entities.ScheduleSessionEntity;
import com.utp.horario.infrastructure.entities.StudentScheduleEntity;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Mapper bidireccional entre el Value Object {@link ScheduleInterval} del dominio
 * (Java puro, sin JPA) y el grafo relacional de la Fase de Normalización:
 * raíz {@link StudentScheduleEntity} → catálogo {@link ScheduleCourseEntity} →
 * calendario plano {@link ScheduleSessionEntity}.
 *
 * <p>Notas de diseño (Fase de Normalización):</p>
 * <ul>
 *   <li>Los ids de fila reutilizan el id del Value Object cuando cabe en
 *       {@code VARCHAR(36)}; en caso contrario (o si viene nulo) se genera un UUID.
 *       Cada guardado es una instantánea: el reemplazo descarta y re-inserta filas.</li>
 *   <li>El emparejamiento sesión ↔ curso sigue las reglas de la pasarela:
 *       {@code session.courseCode == course.code} o, en su defecto,
 *       {@code session.courseName == course.name} (la denominación limpia coincide
 *       siempre en datos vivos). Las sesiones sin curso quedan huérfanas
 *       ({@code course_id} NULL) con sus campos denormalizados intactos, de modo
 *       que el Value Object conserva la paridad exacta.</li>
 *   <li>Las sesiones anidadas {@code Course.sessions} no tienen consumidores en
 *       la aplicación (el calendario plano es la fuente primaria por evento) y no
 *       se reconstruyen al leer: el catálogo guarda columnas atómicas.</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ScheduleMapper {

    private final ObjectMapper objectMapper;

    /**
     * Convierte un horario de dominio en el grafo relacional completo. Cada guardado
     * es una INSTANTÁNEA: el adaptador reemplaza el grafo anterior vía
     * {@code orphanRemoval} y limpia el blob legacy {@code schedule_data}.
     */
    public StudentScheduleEntity toEntity(String studentId, ScheduleInterval schedule) {
        if (schedule == null) return null;
        String periodName = (schedule.getPeriodName() != null && !schedule.getPeriodName().isBlank())
                ? schedule.getPeriodName().trim()
                : null;

        if (periodName == null) {
            throw new IllegalArgumentException(
                    "No se puede persistir el horario del alumno [" + studentId +
                    "]: el periodo académico institucional (periodName) es obligatorio y no fue provisto.");
        }

        EnrichmentStatus enrichmentStatus = schedule.getEnrichmentStatus() != null
                ? schedule.getEnrichmentStatus()
                : EnrichmentStatus.PARTIAL;
        boolean complete = enrichmentStatus == EnrichmentStatus.COMPLETE;
        LocalDate syncDate = complete ? LocalDate.now() : null;

        StudentScheduleEntity root = StudentScheduleEntity.builder()
                .studentCode(studentId)
                .periodName(periodName)
                .periodCode(schedule.getPeriodCode())
                .weekNumber(schedule.getWeekNumber())
                .totalWeeks(schedule.getTotalWeeks())
                .startDate(schedule.getStartDate())
                .endDate(schedule.getEndDate())
                .enrichmentStatus(enrichmentStatus)
                .lastSyncedDate(syncDate)
                .scheduleData(null)
                .courses(new java.util.LinkedHashSet<>())
                .build();

        Map<String, String> sessionCatalogCodesByName = new LinkedHashMap<>();
        if (schedule.getClasses() != null) {
            for (ClassSession cl : schedule.getClasses()) {
                String code = cl.getCourseCode() != null ? cl.getCourseCode().trim() : null;
                String name = cl.getCourseName() != null ? cl.getCourseName().trim() : null;
                if (code != null && isOfficialCatalogCode(code) && name != null) {
                    sessionCatalogCodesByName.putIfAbsent(normalizeTerm(name), code.toUpperCase());
                }
            }
        }

        if (schedule.getCourses() != null) {
            for (Course course : schedule.getCourses()) {
                root.getCourses().add(toCourseEntity(root, course, sessionCatalogCodesByName));
            }
        }
        if (schedule.getClasses() != null) {
            for (ClassSession session : schedule.getClasses()) {
                if (session.getStartAt() == null) {
                    log.debug("[ScheduleMapper] Sesión omitida en horario: curso='{}', sección='{}' sin startAt (no es evento agendable)",
                            session.getCourseName(), session.getSection());
                    continue;
                }
                ScheduleCourseEntity owner = findOwner(session, root.getCourses());
                if (owner != null) {
                    ScheduleSessionEntity row = toSessionEntity(root, session);
                    if (row.getCourseCode() == null && owner.getCourseCode() != null) {
                        row.setCourseCode(owner.getCourseCode());
                    }
                    row.setCourse(owner);
                    owner.getSessions().add(row);
                }
                // Sin curso coincidente: la fila huérfana se expone vía toOrphanSessionRows.
            }
        }
        return root;
    }

    /**
     * Filas de calendario sin curso asociado ({@code course_id} NULL). La FK
     * redundante {@code schedule_id} las deja alcanzables por el repositorio de
     * sesiones, de modo que ninguna clase entregada por la pasarela se pierde.
     */
    public List<ScheduleSessionEntity> toOrphanSessionRows(StudentScheduleEntity root, ScheduleInterval schedule) {
        List<ScheduleSessionEntity> orphans = new ArrayList<>();
        if (schedule == null || schedule.getClasses() == null || root == null) return orphans;
        for (ClassSession session : schedule.getClasses()) {
            if (session.getStartAt() == null) {
                log.debug("[ScheduleMapper] Sesión huérfana omitida: curso='{}', sección='{}' sin startAt",
                        session.getCourseName(), session.getSection());
                continue;
            }
            if (findOwner(session, root.getCourses()) == null) {
                orphans.add(toSessionEntity(root, session));
            }
        }
        return orphans;
    }

    /** Reancla las FKs de una instantánea nueva hacia la raíz gestionada (usado en update). */
    public void rebindSchedule(StudentScheduleEntity target, StudentScheduleEntity fresh,
                               List<ScheduleSessionEntity> orphanRows) {
        if (fresh.getCourses() != null) {
            for (ScheduleCourseEntity course : fresh.getCourses()) {
                course.setSchedule(target);
                if (course.getSessions() != null) {
                    for (ScheduleSessionEntity session : course.getSessions()) {
                        session.setSchedule(target);
                    }
                }
            }
        }
        if (orphanRows != null) {
            for (ScheduleSessionEntity session : orphanRows) {
                session.setSchedule(target);
            }
        }
    }

    /**
     * Reconstruye el Value Object de dominio desde el grafo relacional.
     *
     * <p>Estrategia de transición segura: si las colecciones relacionales están
     * vacías y la fila conserva el blob legacy {@code schedule_data}, se deserializa
     * el JSON antiguo (filas aún no resincronizadas).</p>
     */
    public ScheduleInterval toDomain(StudentScheduleEntity entity, List<ScheduleSessionEntity> sessionRows) {
        if (entity == null) return null;

        List<Course> courses = new ArrayList<>();
        if (entity.getCourses() != null) {
            for (ScheduleCourseEntity row : entity.getCourses()) {
                courses.add(toCourseDomain(row));
            }
        }
        List<ClassSession> classes = new ArrayList<>();
        if (sessionRows != null) {
            for (ScheduleSessionEntity row : sessionRows) {
                classes.add(toSessionDomain(row));
            }
        }

        if (courses.isEmpty() && classes.isEmpty()
                && entity.getScheduleData() != null && !entity.getScheduleData().isBlank()) {
            try {
                return objectMapper.readValue(entity.getScheduleData(), ScheduleInterval.class);
            } catch (Exception e) {
                log.warn("Fallback legacy fallido para horario [{}] periodo [{}]: {}",
                        entity.getStudentCode(), entity.getPeriodName(), e.getMessage());
            }
        }

        EnrichmentStatus enrichmentStatus = entity.getEnrichmentStatus() != null
                ? entity.getEnrichmentStatus()
                : (entity.getLastSyncedDate() != null ? EnrichmentStatus.COMPLETE : EnrichmentStatus.PARTIAL);

        return ScheduleInterval.builder()
                .id(entity.getId())
                .periodName(entity.getPeriodName())
                .periodCode(entity.getPeriodCode())
                .weekNumber(entity.getWeekNumber())
                .totalWeeks(entity.getTotalWeeks())
                .startDate(entity.getStartDate())
                .endDate(entity.getEndDate())
                .courses(courses)
                .classes(classes)
                .enrichmentStatus(enrichmentStatus)
                .snapshotDate(entity.getLastSyncedDate())
                .build();
    }

    // ── Escritura: dominio → entidades ──

    /**
     * Patrón canónico del código de catálogo de la UTP:
     * - Regular: exactamente 6 dígitos seguidos de 4 caracteres alfanuméricos (ej. "100000ST61", "100000SI82").
     * - Taller: 5 dígitos ("10000") seguidos de "TE" y 3 dígitos (ej. "10000TE103").
     */
    private static final Pattern UTP_CATALOG_CODE_PATTERN = Pattern.compile("(?i)^(?:\\d{6}[A-Z0-9]{4}|10000TE\\d{3})$");

    private static boolean isOfficialCatalogCode(String code) {
        return code != null && UTP_CATALOG_CODE_PATTERN.matcher(code.trim()).matches();
    }

    private static String normalizeTerm(String text) {
        if (text == null) return "";
        String normalized = java.text.Normalizer.normalize(text, java.text.Normalizer.Form.NFD);
        return normalized.replaceAll("\\p{M}", "").toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    private static boolean isBogusCode(String code) {
        if (code == null) return true;
        String clean = code.trim().toLowerCase();
        return clean.isBlank() || clean.equals("null") || clean.equals("undefined")
                || clean.equals("tbd") || clean.equals("n/a") || clean.equals("na")
                || clean.equals("-") || clean.equals("0") || clean.equals("error")
                || clean.equals("none");
    }

    private static String resolveSanitizedCourseCode(Course course, Map<String, String> sessionCatalogCodesByName) {
        if (course == null) return null;
        String rawCode = course.getCode() != null ? course.getCode().trim() : null;
        String rawName = course.getName() != null ? course.getName().trim() : null;

        // 1. Si las sesiones de clase ya tienen un código oficial canónico para esta asignatura, tiene máxima prioridad.
        if (rawName != null && sessionCatalogCodesByName != null) {
            String fromSession = sessionCatalogCodesByName.get(normalizeTerm(rawName));
            if (fromSession != null && isOfficialCatalogCode(fromSession)) {
                return fromSession.toUpperCase();
            }
        }

        // 2. Si el código candidato es un código oficial UTP legítimo
        if (isOfficialCatalogCode(rawCode)) {
            return rawCode.toUpperCase();
        }

        // 3. Si el código candidato es espurio (es null, idéntico al nombre del curso, contiene espacios o es placeholder)
        if (isBogusCode(rawCode)) {
            return null;
        }
        if (rawName != null && normalizeTerm(rawCode).equals(normalizeTerm(rawName))) {
            return null;
        }
        if (rawCode.contains(" ")) {
            return null;
        }

        // 4. Preservar código candidato no espurio (se truncará de forma segura a VARCHAR(128))
        return rawCode;
    }

    private ScheduleCourseEntity toCourseEntity(StudentScheduleEntity root, Course course,
                                                Map<String, String> sessionCatalogCodesByName) {
        String sanitizedCode = resolveSanitizedCourseCode(course, sessionCatalogCodesByName);
        String name = course.getName() != null && !course.getName().isBlank()
                ? course.getName()
                : (sanitizedCode != null ? sanitizedCode : (course.getCode() != null ? course.getCode() : ""));

        ScheduleCourseEntity row = ScheduleCourseEntity.builder()
                .id(rowId(course.getId()))
                .courseCode(truncateSafely(sanitizedCode, 128))
                .courseName(truncateSafely(name, 255))
                .section(truncateSafely(course.getSection(), 64))
                .sectionId(truncateSafely(course.getSection(), 128))
                .classNumber(truncateSafely(course.getSection(), 64))
                .credits(course.getCredits())
                .teacher(truncateSafely(course.getTeacher(), 255))
                .modality(truncateSafely(course.getModality(), 32))
                .weeklyHours(course.getWeeklyHours())
                .build();
        row.setSchedule(root);
        return row;
    }

    private ScheduleSessionEntity toSessionEntity(StudentScheduleEntity root, ClassSession session) {
        String sessionCode = session.getCourseCode();
        String sessionName = session.getCourseName();
        if (sessionCode != null && (sessionCode.contains(" ")
                || (sessionName != null && normalizeTerm(sessionCode).equals(normalizeTerm(sessionName)))
                || isBogusCode(sessionCode))) {
            sessionCode = null;
        }

        ScheduleSessionEntity row = ScheduleSessionEntity.builder()
                .id(rowId(session.getId()))
                .courseCode(truncateSafely(sessionCode, 128))
                .courseName(truncateSafely(session.getCourseName(), 255))
                .section(truncateSafely(session.getSection(), 64))
                .classroom(truncateSafely(session.getClassroom(), 128))
                .building(truncateSafely(session.getBuilding(), 128))
                .floor(truncateSafely(session.getFloor(), 32))
                .teacher(truncateSafely(session.getTeacher(), 255))
                .modality(truncateSafely(session.getModality(), 16))
                .startAt(session.getStartAt())
                .finishAt(session.getFinishAt())
                .zoomLink(session.getZoomLink())
                .environmentType(truncateSafely(session.getEnvironmentType(), 128))
                .classLink(session.getClassLink())
                .sectionId(truncateSafely(session.getSectionId(), 128))
                .sessionType(truncateSafely(session.getSessionType(), 16))
                .build();
        row.setSchedule(root);
        return row;
    }

    // ── Lectura: entidades → dominio ──

    private Course toCourseDomain(ScheduleCourseEntity row) {
        return Course.builder()
                .id(row.getId())
                .code(row.getCourseCode())
                .name(row.getCourseName())
                .section(row.getSection())
                .credits(row.getCredits())
                .teacher(row.getTeacher())
                .modality(row.getModality())
                .weeklyHours(row.getWeeklyHours())
                .build();
    }

    private ClassSession toSessionDomain(ScheduleSessionEntity row) {
        return ClassSession.builder()
                .id(row.getId())
                .courseCode(row.getCourseCode())
                .courseName(row.getCourseName())
                .section(row.getSection())
                .classroom(row.getClassroom())
                .building(row.getBuilding())
                .teacher(row.getTeacher())
                .modality(row.getModality())
                .startAt(row.getStartAt())
                .finishAt(row.getFinishAt())
                .zoomLink(row.getZoomLink())
                .floor(row.getFloor())
                .environmentType(row.getEnvironmentType())
                .classLink(row.getClassLink())
                .sectionId(row.getSectionId())
                .sessionType(row.getSessionType())
                .build();
    }

    // ── Reglas de emparejamiento (reflejan la construcción de la pasarela) ──

    private ScheduleCourseEntity findOwner(ClassSession session, Iterable<ScheduleCourseEntity> catalog) {
        if (catalog == null) return null;
        for (ScheduleCourseEntity course : catalog) {
            if (codeMatches(session, course) || nameMatches(session, course)) {
                return course;
            }
        }
        return null;
    }

    private boolean codeMatches(ClassSession session, ScheduleCourseEntity course) {
        return session.getCourseCode() != null && course.getCourseCode() != null
                && session.getCourseCode().trim().equalsIgnoreCase(course.getCourseCode().trim());
    }

    private boolean nameMatches(ClassSession session, ScheduleCourseEntity course) {
        return session.getCourseName() != null && course.getCourseName() != null
                && session.getCourseName().trim().equalsIgnoreCase(course.getCourseName().trim());
    }

    /**
     * Genera una clave primaria única por fila (UUID v4 de 36 caracteres).
     * Nunca reutiliza el slug/ID global de la pasarela (ej. "c-lenguajes-de-programaci-n")
     * porque distintos estudiantes comparten cursos y colisionarían en PRIMARY KEY.
     */
    private String rowId(String candidate) {
        return UUID.randomUUID().toString();
    }

    /**
     * Politica Zero-Crash (Fase 1.1): sanitiza todo string antes de asignarlo a una
     * columna acotada. Recorta espacios y, si el valor excede la cota de la columna
     * (cotas holgadas tras la ampliación a 128), lo trunca en el límite. Con esto la
     * transacción relacional de MySQL jamás falla por {@code Data truncation}, ante
     * cualquier emisión anómala futura de la pasarela institucional. Los links
     * (zoom/class) persisten en columnas TEXT y no requieren truncado.
     */
    static String truncateSafely(String value, int maxLength) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}
