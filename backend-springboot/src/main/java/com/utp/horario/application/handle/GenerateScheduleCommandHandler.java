package com.utp.horario.application.handle;

import com.utp.horario.application.command.GenerateScheduleCommand;
import com.utp.horario.application.service.TelemetryService;
import com.utp.horario.domain.model.exceptions.AuthenticationException;
import com.utp.horario.domain.model.exceptions.ScheduleUnavailableException;
import com.utp.horario.domain.model.exceptions.UpstreamServiceException;
import com.utp.horario.domain.model.repositories.IScheduleRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import com.utp.horario.domain.model.value_objects.DataSource;
import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.domain.model.value_objects.Freshness;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class GenerateScheduleCommandHandler {

    private final IScheduleRepository repository;
    private final IUtpPortalGateway utpPortalGateway;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private TelemetryService telemetryService;

    public ScheduleInterval handle(GenerateScheduleCommand command) {
        return syncScheduleFromUtp(command.getStudentId(), command.getToken(), command.getPeriod());
    }

    /**
     * Consulta del horario del alumno con regla de honestidad de datos:
     * 1. Local-first: si ya existe snapshot sincronizado hoy, se sirve inmediatamente (FRESH).
     * 2. Si no, se contacta a la pasarela institucional.
     * 3. Ante fallo upstream (5xx/red/timeout), se degrada honestamente al snapshot local previo
     *    conservando su enrichmentStatus real pero marcando provenance como (LOCAL_SNAPSHOT, STALE).
     * 4. En cold start sin snapshot previo ante fallo de pasarela, se propaga el error (Fail-Fast).
     */
    public ScheduleInterval getStudentSchedule(String studentId, String period, String token) {
        if (studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            throw new IllegalArgumentException("Identidad de estudiante inválida para consultar horario");
        }

        // 1. Local-first: snapshot sincronizado hoy
        Optional<ScheduleInterval> today =
                repository.findByStudentIdAndPeriodSyncedSince(studentId, period, LocalDate.now());
        if (today.isPresent() && isNonEmpty(today.get())) {
            log.info("[GenerateSchedule] ⚡ Local-first Read Model: horario vigente en BD para [{}/{}] (sincronizado hoy), sin llamada a la pasarela",
                    studentId, period);
            return today.get().withProvenance(DataSource.LOCAL_SNAPSHOT, Freshness.FRESH);
        }

        // 2. Pasarela. Solo se captura la indisponibilidad (5xx/timeout/red); los errores de
        //    autenticación y de validación DEBEN seguir propagándose de forma fail-fast.
        RuntimeException gatewayFailure = null;
        if (token != null && !token.isBlank()) {
            try {
                ScheduleInterval interval = utpPortalGateway.fetchSchedule(token, period);
                if (interval != null && isNonEmpty(interval)) {
                    ScheduleInterval saved = repository.save(studentId, interval);
                    ScheduleInterval out = (saved != null) ? saved : interval;
                    recordScheduleTelemetry(studentId, "getStudentSchedule", out);
                    Freshness f = (interval.getEnrichmentStatus() == EnrichmentStatus.COMPLETE)
                            ? Freshness.FRESH : Freshness.STALE;
                    return out.withProvenance(DataSource.GATEWAY, f);
                }
                log.warn("[GenerateSchedule] La pasarela no entregó horario para [{}/{}]", studentId, period);
            } catch (UpstreamServiceException e) {
                gatewayFailure = e;
                log.warn("[GenerateSchedule] Pasarela no disponible para [{}/{}]: {}", studentId, period, e.getMessage());
            } catch (AuthenticationException | IllegalArgumentException e) {
                throw e;
            } catch (RuntimeException e) {
                gatewayFailure = e;
                log.warn("[GenerateSchedule] Error inesperado contactando la pasarela para [{}/{}]: {}", studentId, period, e.getMessage());
            }
        }

        // 3. Snapshot previo: conserva el enrichmentStatus REAL; solo cambia origen y frescura
        Optional<ScheduleInterval> snapshot = repository.findByStudentIdAndPeriod(studentId, period);
        if (snapshot.isPresent() && isNonEmpty(snapshot.get())) {
            log.info("[GenerateSchedule] Sirviendo snapshot STALE para [{}/{}] (estado={})",
                    studentId, period, snapshot.get().getEnrichmentStatus());
            return snapshot.get().withProvenance(DataSource.LOCAL_SNAPSHOT, Freshness.STALE);
        }

        // 4. Cold start con pasarela caída => error, NO horario vacío inventado
        if (gatewayFailure != null) {
            throw gatewayFailure;
        }

        log.warn("[GenerateSchedule] Sin horario oficial ni copia local para [{}/{}] — se declara ausencia (lectura)",
                studentId, period);
        return buildHonestEmptyInterval(studentId, period);
    }

    /**
     * Sincronización EXPLÍCITA solicitada por el cliente: si la pasarela no puede
     * entregar el horario se declara la ausencia (HTTP 503 reintentable
     * vía {@code ScheduleUnavailableException}), nunca un intervalo fabricado.
     */
    public ScheduleInterval syncScheduleFromUtp(String studentId, String token, String period) {
        if (studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            throw new IllegalArgumentException("Identidad de estudiante inválida para sincronizar horario");
        }
        ScheduleInterval interval = utpPortalGateway.fetchSchedule(token, period);
        if (interval == null) {
            throw new ScheduleUnavailableException(
                    "Horario no disponible para '" + period + "': la pasarela oficial no respondió. Reintenta en unos segundos.");
        }
        ScheduleInterval saved = repository.save(studentId, interval);
        ScheduleInterval out = (saved != null) ? saved : interval;
        recordScheduleTelemetry(studentId, "syncScheduleFromUtp", out);
        Freshness f = (interval.getEnrichmentStatus() == EnrichmentStatus.COMPLETE)
                ? Freshness.FRESH : Freshness.STALE;
        return out.withProvenance(DataSource.GATEWAY, f);
    }

    /**
     * Importación directa de horario (Multi-tenant): guarda el snapshot oficial
     * directamente en el repositorio del estudiante autenticado.
     */
    public ScheduleInterval importSchedule(String studentId, ScheduleInterval schedule) {
        if (studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            throw new IllegalArgumentException("Identidad de estudiante inválida para importar horario");
        }
        if (schedule == null || !isNonEmpty(schedule)) {
            throw new IllegalArgumentException("El horario proporcionado no contiene sesiones de clase válidas");
        }
        log.info("[GenerateSchedule] 📥 Importando horario para [{}] ({} clases, {} cursos)",
                studentId,
                schedule.getClasses() != null ? schedule.getClasses().size() : 0,
                schedule.getCourses() != null ? schedule.getCourses().size() : 0);
        return repository.save(studentId, schedule);
    }

    /**
     * Bootstrap de sesión (Fase 0.7): estrategia LOCAL-FIRST con ventana de frescura.
     */
    public ScheduleInterval ensureFreshSchedule(String studentId, String token, String period, LocalDate minSyncDate) {
        if (studentId == null || studentId.isBlank() || "current-student".equalsIgnoreCase(studentId)) {
            throw new IllegalArgumentException("Identidad de estudiante inválida para sincronizar horario");
        }

        Optional<ScheduleInterval> fresh =
                repository.findByStudentIdAndPeriodSyncedSince(studentId, period, minSyncDate);
        if (fresh.isPresent() && isNonEmpty(fresh.get())) {
            log.info("[GenerateSchedule] ⚡ Bootstrap local-first: horario vigente en BD para [{}/{}] (sincronizado ≥ {}), sin llamada a la pasarela",
                    studentId, period, minSyncDate);
            return fresh.get().withProvenance(DataSource.LOCAL_SNAPSHOT, Freshness.FRESH);
        }

        ScheduleInterval interval = null;
        RuntimeException gatewayFailure = null;
        if (token != null && !token.isBlank()) {
            try {
                interval = utpPortalGateway.fetchSchedule(token, period);
            } catch (UpstreamServiceException e) {
                gatewayFailure = e;
                log.warn("[GenerateSchedule] Pasarela no disponible en bootstrap para [{}/{}]: {}", studentId, period, e.getMessage());
            } catch (AuthenticationException | IllegalArgumentException e) {
                throw e;
            } catch (RuntimeException e) {
                gatewayFailure = e;
                log.warn("[GenerateSchedule] Error inesperado en bootstrap para [{}/{}]: {}", studentId, period, e.getMessage());
            }
        }
        if (interval != null && isNonEmpty(interval)) {
            ScheduleInterval saved = repository.save(studentId, interval);
            ScheduleInterval out = (saved != null) ? saved : interval;
            recordScheduleTelemetry(studentId, "bootstrap", out);
            Freshness f = (interval.getEnrichmentStatus() == EnrichmentStatus.COMPLETE)
                    ? Freshness.FRESH : Freshness.STALE;
            return out.withProvenance(DataSource.GATEWAY, f);
        }

        Optional<ScheduleInterval> stale = repository.findByStudentIdAndPeriod(studentId, period);
        if (stale.isPresent() && isNonEmpty(stale.get())) {
            log.warn("[GenerateSchedule] ⚠️ Pasarela sin respuesta en bootstrap [{}/{}]: se sirve el snapshot previo persistido (STALE)",
                    studentId, period);
            return stale.get().withProvenance(DataSource.LOCAL_SNAPSHOT, Freshness.STALE);
        }

        if (gatewayFailure != null) {
            throw gatewayFailure;
        }

        throw new ScheduleUnavailableException(
                "Horario no disponible para '" + period + "': la pasarela oficial no respondió. Reintenta en unos segundos.");
    }

    private void recordScheduleTelemetry(String studentId, String origin, ScheduleInterval saved) {
        if (telemetryService == null || saved == null) return;
        boolean partial = saved.getEnrichmentStatus() != EnrichmentStatus.COMPLETE;
        int coursesCount = saved.getCourses() != null ? saved.getCourses().size() : 0;
        int classesCount = saved.getClasses() != null ? saved.getClasses().size() : 0;
        telemetryService.recordAsync(
                studentId,
                "SCHEDULE_SYNC",
                partial ? "WARN" : "INFO",
                200,
                null,
                "/api/v1/schedule#" + origin,
                "Horario persistido (" + saved.getEnrichmentStatus() + "): courses=" + coursesCount + ", classes=" + classesCount,
                saved.getPeriodName(),
                null
        );
    }

    private boolean isNonEmpty(ScheduleInterval interval) {
        return interval != null && (
                (interval.getClasses() != null && !interval.getClasses().isEmpty()) ||
                (interval.getCourses() != null && !interval.getCourses().isEmpty())
        );
    }

    /**
     * Intervalo de ausencia: identifica al alumno y periodo consultados, sin clases,
     * cursos, fechas ni semanas inventadas. Es la representación honesta de "aún no
     * hay datos", no un horario fabricado.
     */
    private ScheduleInterval buildHonestEmptyInterval(String studentId, String period) {
        return ScheduleInterval.builder()
                .id("empty-" + studentId)
                .periodName(period)
                .classes(List.of())
                .courses(List.of())
                .enrichmentStatus(EnrichmentStatus.PARTIAL)
                .source(DataSource.LOCAL_SNAPSHOT)
                .freshness(Freshness.STALE)
                .build();
    }
}
