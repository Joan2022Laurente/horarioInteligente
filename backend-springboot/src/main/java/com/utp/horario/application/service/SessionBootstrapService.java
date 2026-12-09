package com.utp.horario.application.service;

import com.utp.horario.application.dtos.SessionBootstrapDto.SessionBootstrapResult;
import com.utp.horario.application.handle.GenerateScheduleCommandHandler;
import com.utp.horario.application.handle.SyncTaskCommandHandler;
import com.utp.horario.application.service.tool.AcademicToolService;
import com.utp.horario.domain.model.aggregate.Syllabus;
import com.utp.horario.domain.model.aggregate.TaskSyncItem;
import com.utp.horario.domain.model.exceptions.ScheduleUnavailableException;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import com.utp.horario.domain.model.value_objects.ClassSession;
import com.utp.horario.domain.model.value_objects.Course;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Auto-Bootstrap Integral de sesión (Fase 0.7): caso de uso unificado que prepara la
 * sesión del estudiante para operar sin estados vacíos ni gastos de tokens evitables.
 *
 * <p>Pipeline:
 * <ol>
 *   <li><b>Horario local-first:</b> si MySQL ya tiene un snapshot oficial sincronizado
 *       hoy ({@link GenerateScheduleCommandHandler#ensureFreshSchedule}), se sirve de
 *       base de datos en milisegundos y la pasarela no se consulta — el re-login no
 *       repite la latencia remota. Solo los snapshots ausentes o vencidos disparan el
 *       fetch oficial; si la pasarela no responde degrada al snapshot previo en vez de
 *       abortar el login (excepción declarada solo cuando no hay datos de ninguna
 *       fuente).</li>
 *   <li><b>Extracción de cursos:</b> códigos únicos de asignatura matriculada a partir
 *       del intervalo vigente (fuentes declarativas y horario).</li>
 *   <li><b>Sílabos concurrentes:</b> para cada curso se resuelve el sílabo vía
 *       {@link SyllabusService#getSyllabus(String, String, String, String)}, que es
 *       local-first: los sílabos ya persistidos (HIT local, milisegundos) no tocan la
 *       pasarela y solo los faltantes se descargan, en paralelo, con un presupuesto de
 *       espera acotado — los pendientes concluyen en segundo plano y quedan
 *       reintentables, para que el login no quede bloqueado por un PDF remoto.</li>
 *   <li><b>Pre-sync de actividades (segundo plano):</b> se lanzan, sin bloquear el
 *       login, las descargas de tareas/actividades oficiales, que persisten con
 *       vigencia del día; la vista HOY sirve del Read Model de MySQL sin
 *       scraping remoto.</li>
 * </ol>
 *
 * <p><b>Regla de honestidad:</b> el resultado reporta los faltantes pero nunca inventa
 * sílabos ni semanas; los faltantes son reintentables sin repetir el paso 1.</p>
 */
@Slf4j
@Service
public class SessionBootstrapService {

    /**
     * Tope de descargas de sílabos en paralelo. Cota de seguridad para un dyno pequeño:
     * las llamadas son IO-bound (pasarela que parsea PDFs), por lo que algunos hilos
     * simultáneos basta para acotar el tiempo total sin agotar recursos.
     */
    static final int MAX_PARALLEL_SYLLABUS_FETCHES = 8;

    /**
     * Presupuesto de espera por los sílabos que deban descargarse de la pasarela
     * durante el login. Vencido el plazo, los downloads siguen en segundo plano y
     * persisten al completarse (reintentables en el siguiente bootstrap): el
     * stepper reporta el conteo real confirmado y el login no se congela.
     *
     * <p>Adaptativo por cantidad de cursos: el presupuesto fijo de 8 s dejaba
     * pendientes reales (5/8 en un login del 2026-12-09, completados luego en
     * segundo plano). Escala 2 s por curso con piso 8 s y techo 18 s, para que
     * el bootstrap completo (horario + sílabos + tareas) se mantenga con margen
     * bajo el timeout de router de Heroku (30 s).</p>
     */
    static final int SYLLABUS_BUDGET_MIN_SECONDS = 8;
    static final int SYLLABUS_BUDGET_MAX_SECONDS = 18;

    static int syllabusBudgetSeconds(int targetCount) {
        int scaled = 4 + Math.max(0, targetCount) * 2;
        return Math.min(SYLLABUS_BUDGET_MAX_SECONDS, Math.max(SYLLABUS_BUDGET_MIN_SECONDS, scaled));
    }

    private final GenerateScheduleCommandHandler scheduleSyncHandler;
    private final SyllabusService syllabusService;
    private final SyncTaskCommandHandler taskPrimerHandler;
    private final IUtpPortalGateway utpPortalGateway;
    private final IStudentRepository studentRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private TelemetryService telemetryService;

    @org.springframework.beans.factory.annotation.Autowired
    public SessionBootstrapService(
            GenerateScheduleCommandHandler scheduleSyncHandler,
            SyllabusService syllabusService,
            SyncTaskCommandHandler taskPrimerHandler,
            @org.springframework.beans.factory.annotation.Autowired(required = false) IUtpPortalGateway utpPortalGateway,
            @org.springframework.beans.factory.annotation.Autowired(required = false) IStudentRepository studentRepository) {
        this.scheduleSyncHandler = scheduleSyncHandler;
        this.syllabusService = syllabusService;
        this.taskPrimerHandler = taskPrimerHandler;
        this.utpPortalGateway = utpPortalGateway;
        this.studentRepository = studentRepository;
    }

    public SessionBootstrapService(
            GenerateScheduleCommandHandler scheduleSyncHandler,
            SyllabusService syllabusService,
            SyncTaskCommandHandler taskPrimerHandler) {
        this(scheduleSyncHandler, syllabusService, taskPrimerHandler, null, null);
    }

    public SessionBootstrapResult bootstrapStudentData(String studentCode, String token, String period) {
        if (studentCode == null || studentCode.isBlank() || "current-student".equalsIgnoreCase(studentCode)) {
            throw new IllegalArgumentException("Identidad de estudiante inválida para el bootstrap de sesión");
        }
        long startedAt = System.currentTimeMillis();
        String effectivePeriod = (period == null || period.isBlank()) ? null : period.trim();

        // Paso 1: horario local-first — si MySQL ya tiene snapshot oficial sincronizado
        // hoy se sirve en milisegundos (sin llamada a la pasarela); si falta o venció,
        // fetch oficial; si la pasarela no responde degrada al snapshot previo persistido.
        ScheduleInterval schedule = null;
        try {
            schedule = scheduleSyncHandler.ensureFreshSchedule(
                    studentCode, token, effectivePeriod, LocalDate.now());
        } catch (ScheduleUnavailableException ex) {
            log.warn("[SessionBootstrap] ⚠️ Horario no disponible en pasarela para [{}/{}]: {}",
                    studentCode, effectivePeriod, safeMessage(ex));
            if (telemetryService != null) {
                telemetryService.recordExceptionAsync(
                        studentCode, "SCHEDULE_SYNC", 503, "/api/v1/auth/bootstrap#schedule", ex);
            }
        }

        // Paso 2: cursos matriculados únicos (declarativos + horario)
        List<CourseTarget> targets = new ArrayList<>();
        if (schedule != null) {
            targets.addAll(enrolledCourseTargets(schedule));
        }

        // Resiliencia multi-tenant: si el horario directo no entregó asignaturas, consultar resumen oficial de cursos
        if (targets.isEmpty() && token != null && !token.isBlank() && utpPortalGateway != null) {
            try {
                var summaries = utpPortalGateway.fetchCoursesSummary(token);
                if (summaries != null && !summaries.isEmpty()) {
                    for (var cs : summaries) {
                        if (cs.courseCode() != null && !cs.courseCode().isBlank()) {
                            targets.add(new CourseTarget(cs.courseCode().trim(), null));
                        }
                    }
                    log.info("[SessionBootstrap] 📚 {} curso(s) recuperados de /courses/summary para [{}]", targets.size(), studentCode);
                }
            } catch (Exception ex) {
                log.debug("[SessionBootstrap] No se pudo recuperar cursos de summary: {}", ex.getMessage());
                if (telemetryService != null) {
                    telemetryService.recordExceptionAsync(
                            studentCode, "AUTH_BOOTSTRAP", 502, "/api/v1/auth/bootstrap#courses-summary", ex);
                }
            }
        }

        // Si no hay cursos por pasarela remota, verificar si el perfil del estudiante ya tiene cursos asignados
        if (targets.isEmpty() && studentRepository != null) {
            studentRepository.findByStudentCode(studentCode).ifPresent(profile -> {
                if (profile.getEnrolledCourseCodes() != null && !profile.getEnrolledCourseCodes().isEmpty()) {
                    for (String code : profile.getEnrolledCourseCodes()) {
                        if (code != null && !code.isBlank()) {
                            targets.add(new CourseTarget(code.trim(), null));
                        }
                    }
                    log.info("[SessionBootstrap] 📚 {} curso(s) detectados desde el perfil de [{}]", targets.size(), studentCode);
                }
            });
        }

        // Sin horario oficial no se fabrica ningún intervalo: se declara la ausencia.
        log.info("[SessionBootstrap] 📚 {} curso(s) matriculado(s) detectado(s) para [{}]", targets.size(), studentCode);

        // Paso 3: sílabos locales-first, faltantes en paralelo
        int synced = resolveSyllabiConcurrently(studentCode, targets, token);

        // Paso 4 (no bloqueante): pre-sincronización de actividades/tareas oficiales en
        // segundo plano — la vista HOY servirá del Read Model de MySQL sin scraping.
        launchActivitiesPrimer(studentCode, token);

        boolean scheduleSynced = schedule != null;
        long durationMs = System.currentTimeMillis() - startedAt;
        log.info("[SessionBootstrap] Bootstrap de [{}]: horario={} sílabos {}/{}",
                studentCode, scheduleSynced, synced, targets.size());
        if (telemetryService != null) {
            boolean incomplete = !scheduleSynced || synced < targets.size();
            telemetryService.recordAsync(
                    studentCode,
                    "AUTH_BOOTSTRAP",
                    incomplete ? "WARN" : "INFO",
                    200,
                    null,
                    "/api/v1/auth/bootstrap",
                    "Bootstrap: horario=" + scheduleSynced + ", cursos=" + targets.size() + ", silabos=" + synced + "/" + targets.size(),
                    null,
                    durationMs
            );
        }
        return new SessionBootstrapResult(scheduleSynced, targets.size(), synced, targets.size());
    }

    /**
     * Pre-sync disparo-olvidado de las actividades oficiales: se descargan y
     * persisten en segundo plano con vigencia del día (last_synced_date). No
     * bloquea ni amplía el presupuesto del login; si aún no concluye cuando la
     * vista HOY consulta actividades, esa primera consulta responde desde la
     * pasarela y persiste, y todas las siguientes del día son Read Model local.
     */
    private void launchActivitiesPrimer(String studentCode, String token) {
        if (token == null || token.isBlank()) {
            log.info("[SessionBootstrap] ℹ️ Sin token de sesión: no se lanza el pre-sync de actividades de [{}]", studentCode);
            return;
        }
        ExecutorService pool = Executors.newFixedThreadPool(1);
        try {
            pool.submit(() -> {
                try {
                    List<TaskSyncItem> persisted = taskPrimerHandler.syncTasksFromUtp(studentCode, token, null);
                    log.info("[SessionBootstrap] 📦 Pre-sync de actividades en segundo plano: {} fila(s) vigentes para [{}]",
                            persisted != null ? persisted.size() : 0, studentCode);
                } catch (Exception ex) {
                    log.warn("[SessionBootstrap] ⚠️ Pre-sync de actividades pendiente para [{}]: {}",
                            studentCode, safeMessage(ex));
                    if (telemetryService != null) {
                        telemetryService.recordExceptionAsync(
                                studentCode,
                                "TASKS_SYNC",
                                resolveTelemetryStatus(ex, 502),
                                "/api/v1/auth/bootstrap#tasks-primer",
                                ex);
                    }
                }
            });
        } finally {
            pool.shutdown();
        }
    }

    /**
     * Extrae los pares (courseCode, sectionId) únicos del intervalo oficial: primero los
     * cursos declarativos, luego las sesiones del horario que los confirmen o summ
     * asignaturas sin declaración. La primera sección vista gana.
     */
    private List<CourseTarget> enrolledCourseTargets(ScheduleInterval schedule) {
        Map<String, String> sectionByCode = new LinkedHashMap<>();
        // Primero el UUID de sección PAO desde las sesiones (clave canónica que la
        // pasarela y la SPA oficial usan); la sección numérica del catálogo es solo
        // respaldo cuando ninguna sesión trae UUID.
        if (schedule.getClasses() != null) {
            for (ClassSession cs : schedule.getClasses()) {
                if (cs.getCourseCode() != null && !cs.getCourseCode().isBlank()) {
                    String code = cs.getCourseCode().trim();
                    String sec = normalize(cs.getSectionId());
                    if (sec != null && !sec.isBlank()) {
                        sectionByCode.putIfAbsent(code, sec);
                    } else {
                        sectionByCode.putIfAbsent(code, "");
                    }
                }
            }
        }
        if (schedule.getCourses() != null) {
            for (Course c : schedule.getCourses()) {
                if (c.getCode() != null && !c.getCode().isBlank()) {
                    String code = c.getCode().trim();
                    String current = sectionByCode.get(code);
                    if (current == null || current.isBlank()) {
                        String sec = normalize(c.getSection());
                        sectionByCode.put(code, sec != null ? sec : "");
                    }
                }
            }
        }
        return sectionByCode.entrySet().stream()
                .map(e -> new CourseTarget(e.getKey(), e.getValue().isBlank() ? null : e.getValue()))
                .toList();
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    /**
     * Resuelve los sílabos de todos los cursos en paralelo; cada descarga fallida
     * (pasarela ocupada, PDF no verificable) cuenta como pendiente y NO aborta el resto.
     * La espera por los faltantes remotos es acotada por el presupuesto
     * adaptativo {@link #syllabusBudgetSeconds(int)}: los downloads inconclusos
     * continúan en segundo plano y persisten al completarse.
     */
    private int resolveSyllabiConcurrently(String studentCode, List<CourseTarget> targets, String token) {
        if (targets.isEmpty()) {
            return 0;
        }
        ExecutorService pool = Executors.newFixedThreadPool(
                Math.min(targets.size(), MAX_PARALLEL_SYLLABUS_FETCHES));
        AtomicInteger synced = new AtomicInteger();
        Set<String> settledCourses = ConcurrentHashMap.newKeySet();
        try {
            List<CompletableFuture<Void>> jobs = targets.stream()
                    .map(target -> CompletableFuture.runAsync(() -> {
                        try {
                            Syllabus syllabus = syllabusService.getSyllabus(
                                    target.courseCode(), target.sectionId(), null, token);
                            if (syllabus != null) {
                                synced.incrementAndGet();
                            } else if (telemetryService != null) {
                                telemetryService.recordAsync(
                                        studentCode,
                                        "SYLLABUS_SYNC",
                                        "WARN",
                                        404,
                                        "SyllabusNull",
                                        syllabusEndpoint(target),
                                        "Sílabo nulo para curso=[" + target.courseCode() + "] sectionId=[" + target.sectionId() + "]",
                                        null,
                                        null);
                            }
                        } catch (Exception ex) {
                            log.warn("[SessionBootstrap] ⚠️ Sílabo pendiente de [{}]: {}",
                                    target.courseCode(), safeMessage(ex));
                            if (telemetryService != null) {
                                telemetryService.recordExceptionAsync(
                                        studentCode,
                                        "SYLLABUS_SYNC",
                                        resolveTelemetryStatus(ex, 502),
                                        syllabusEndpoint(target),
                                        ex);
                            }
                        } finally {
                            settledCourses.add(target.courseCode());
                        }
                    }, pool))
                    .toList();
            int budgetSeconds = syllabusBudgetSeconds(targets.size());
            try {
                CompletableFuture.allOf(jobs.toArray(new CompletableFuture[0]))
                        .get(budgetSeconds, TimeUnit.SECONDS);
            } catch (TimeoutException timeoutEx) {
                List<String> pending = targets.stream()
                        .map(CourseTarget::courseCode)
                        .filter(code -> !settledCourses.contains(code))
                        .toList();
                log.warn("[SessionBootstrap] ⏱️ Presupuesto de {} s agotado esperando sílabos remotos: "
                        + "pendientes={}",
                        budgetSeconds, pending);
                if (telemetryService != null) {
                    telemetryService.recordAsync(
                            studentCode,
                            "SYLLABUS_SYNC",
                            "WARN",
                            504,
                            "TimeoutException",
                            "/api/v1/auth/bootstrap#syllabi-timeout",
                            "Presupuesto de " + budgetSeconds + "s agotado; pendientes=" + pending,
                            null,
                            budgetSeconds * 1000L);
                }
            } catch (ExecutionException ex) {
                log.warn("[SessionBootstrap] ⚠️ Fallo agregado resolviendo sílabos: {}", safeMessage(ex));
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                log.warn("[SessionBootstrap] ⚠️ Resolución de sílabos interrumpida: {}", safeMessage(ex));
            }
        } finally {
            pool.shutdown();
        }
        return synced.get();
    }

    private String syllabusEndpoint(CourseTarget target) {
        String base = "/api/v1/auth/bootstrap#syllabus/" + target.courseCode();
        return target.sectionId() != null ? base + "?sectionId=" + target.sectionId() : base;
    }

    private int resolveTelemetryStatus(Exception ex, int fallback) {
        String msg = ex.getMessage();
        if (msg != null) {
            if (msg.contains("401")) return 401;
            if (msg.contains("403")) return 403;
            if (msg.contains("404")) return 404;
            if (msg.contains("400")) return 400;
            if (msg.contains("503")) return 503;
        }
        return fallback;
    }

    /** Objetivo de resolución de sílabo: código oficial de asignatura + su sección. */
    private record CourseTarget(String courseCode, String sectionId) {}

    private String safeMessage(Exception ex) {
        String message = ex.getMessage();
        return (message == null || message.isBlank()) ? ex.getClass().getSimpleName() : message;
    }
}
