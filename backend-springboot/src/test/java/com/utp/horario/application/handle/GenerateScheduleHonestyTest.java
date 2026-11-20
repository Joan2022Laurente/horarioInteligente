package com.utp.horario.application.handle;

import com.utp.horario.domain.model.exceptions.ScheduleUnavailableException;
import com.utp.horario.domain.model.exceptions.UpstreamServiceException;
import com.utp.horario.domain.model.repositories.IScheduleRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import com.utp.horario.domain.model.value_objects.Course;
import com.utp.horario.domain.model.value_objects.DataSource;
import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.domain.model.value_objects.Freshness;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Regla de honestidad de datos del horario.
 *
 * <p>Cuando la pasarela no entrega el horario oficial ({@code fetchSchedule} → null),
 * el handler degrada al Read Model local o declara la ausencia — nunca adopta, ni
 * persiste, ni presenta un intervalo fabricado (fechas hardcodeadas 'interval-empty').</p>
 *
 * <p>Todos los colaboradores son mocks: ninguna prueba toca la pasarela real ni MySQL.</p>
 */
class GenerateScheduleHonestyTest {

    private static final String STUDENT = "U23307609";
    private static final String PERIOD = "2026 - Ciclo 2 Agosto";
    private static final String TOKEN = "Bearer token-fake";

    private IScheduleRepository repository;
    private IUtpPortalGateway gateway;
    private GenerateScheduleCommandHandler handler;

    @BeforeEach
    void setUp() {
        repository = Mockito.mock(IScheduleRepository.class);
        gateway = Mockito.mock(IUtpPortalGateway.class);
        handler = new GenerateScheduleCommandHandler(repository, gateway);
    }

    /**
     * Snapshot oficial con contenido académico real. El handler considera "no vacío"
     * solo si hay clases o cursos; un intervalo con listas vacías se descarta como
     * ausencia honesta. Se aporta un curso real (sin fechas ni clases inventadas)
     * para que el fixture represente efectivamente un horario sincronizado.
     */
    private ScheduleInterval realInterval() {
        return ScheduleInterval.builder()
                .id("interval-123")
                .periodName(PERIOD)
                .startDate(java.time.LocalDate.parse("2026-08-17"))
                .endDate(java.time.LocalDate.parse("2026-12-20"))
                .classes(List.of())
                .courses(List.of(Course.builder()
                        .code("100000ST61")
                        .name("DESARROLLO WEB INTEGRADO")
                        .build()))
                .build();
    }

    @Test
    @DisplayName("Gateway sin respuesta + copia local válida: se sirve el Read Model y no se guarda nada")
    void gatewayMissDegradesToLocalReadModel() {
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(null);
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD)).thenReturn(Optional.of(realInterval()));

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);

        assertEquals("interval-123", result.getId());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Lectura local-first: snapshot sincronizado hoy se sirve de BD sin tocar la pasarela (vista HOY)")
    void localReadServesFreshSnapshotWithoutGateway() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.of(realInterval()));

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);

        assertEquals("interval-123", result.getId());
        verify(gateway, never()).fetchSchedule(anyString(), anyString());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Lectura con snapshot vencido: mantiene la regla previa (pasarela con sesión, degradación honesta)")
    void staleSnapshotKeepsExistingFreshnessFlow() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        ScheduleInterval official = realInterval();
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(official);
        when(repository.save(eq(STUDENT), eq(official))).thenReturn(official);

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);

        assertEquals("interval-123", result.getId());
        verify(repository).save(STUDENT, official);
    }

    @Test
    @DisplayName("Gateway y copia local vacíos: intervalo honesto sin fechas inventadas ni fabricado 'interval-empty'")
    void totalMissReturnsHonestEmptyIntervalWithoutFabrication() {
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(null);
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD)).thenReturn(Optional.empty());

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);

        assertEquals("empty-" + STUDENT, result.getId());
        assertTrue(result.getClasses().isEmpty(), "El intervalo de ausencia no debe contener clases");
        assertNull(result.getStartDate(), "El intervalo de ausencia no debe inventar fechas oficiales");
        assertNull(result.getEndDate(), "El intervalo de ausencia no debe inventar fechas oficiales");
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Sincronización explícita con gateway sin respuesta: se declara ScheduleUnavailableException")
    void explicitSyncDeclaresAbsenceInsteadOfPersistingFabrication() {
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(null);

        assertThrows(ScheduleUnavailableException.class, () -> handler.syncScheduleFromUtp(STUDENT, TOKEN, PERIOD));
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Gateway entrega horario real: se adopta, se persiste y se devuelve")
    void gatewayHitIsAdoptedAndPersisted() {
        ScheduleInterval official = realInterval();
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(official);
        when(repository.save(eq(STUDENT), eq(official))).thenReturn(official);

        ScheduleInterval result = handler.syncScheduleFromUtp(STUDENT, TOKEN, PERIOD);

        assertEquals("interval-123", result.getId());
        verify(repository).save(STUDENT, official);
    }

    @Test
    @DisplayName("Identidad de estudiante inválida: rechazo sin consultar pasarela ni repositorio")
    void invalidIdentityIsRejectedWithoutRemoteCalls() {
        assertThrows(IllegalArgumentException.class, () -> handler.getStudentSchedule("current-student", PERIOD, TOKEN));
        assertThrows(IllegalArgumentException.class, () -> handler.syncScheduleFromUtp("  ", TOKEN, PERIOD));

        verify(gateway, never()).fetchSchedule(anyString(), anyString());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    // ─── Bootstrap local-first (ensureFreshSchedule) ────────────────────────────

    private static final LocalDate FRESHNESS = LocalDate.now();

    @Test
    @DisplayName("Bootstrap: snapshot vigente en BD se sirve en local sin llamar a la pasarela")
    void bootstrapServesFreshPersistedSnapshotWithoutGateway() {
        when(repository.findByStudentIdAndPeriodSyncedSince(STUDENT, PERIOD, FRESHNESS))
                .thenReturn(Optional.of(realInterval()));

        ScheduleInterval result = handler.ensureFreshSchedule(STUDENT, TOKEN, PERIOD, FRESHNESS);

        assertEquals("interval-123", result.getId());
        verify(gateway, never()).fetchSchedule(anyString(), anyString());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Bootstrap: snapshot vencido o ausente refresca por la pasarela y persiste")
    void bootstrapRefreshesFromGatewayWhenNoFreshSnapshot() {
        when(repository.findByStudentIdAndPeriodSyncedSince(STUDENT, PERIOD, FRESHNESS))
                .thenReturn(Optional.empty());
        ScheduleInterval official = realInterval();
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(official);
        when(repository.save(eq(STUDENT), eq(official))).thenReturn(official);

        ScheduleInterval result = handler.ensureFreshSchedule(STUDENT, TOKEN, PERIOD, FRESHNESS);

        assertEquals("interval-123", result.getId());
        verify(repository).save(STUDENT, official);
    }

    @Test
    @DisplayName("Bootstrap: pasarela sin respuesta + snapshot previo vencido → se sirve el previo sin abortar")
    void bootstrapDegradesToStaleSnapshotWhenGatewayUnavailable() {
        when(repository.findByStudentIdAndPeriodSyncedSince(STUDENT, PERIOD, FRESHNESS))
                .thenReturn(Optional.empty());
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(null);
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD)).thenReturn(Optional.of(realInterval()));

        ScheduleInterval result = handler.ensureFreshSchedule(STUDENT, TOKEN, PERIOD, FRESHNESS);

        assertEquals("interval-123", result.getId());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Bootstrap: ni pasarela ni snapshot previo → se declara la ausencia con excepción honesta")
    void bootstrapDeclaresAbsenceWithoutAnyData() {
        when(repository.findByStudentIdAndPeriodSyncedSince(STUDENT, PERIOD, FRESHNESS))
                .thenReturn(Optional.empty());
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(null);
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD)).thenReturn(Optional.empty());

        assertThrows(ScheduleUnavailableException.class,
                () -> handler.ensureFreshSchedule(STUDENT, TOKEN, PERIOD, FRESHNESS));
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    @Test
    @DisplayName("Bootstrap: identidad inválida es rechazada sin consultar pasarela ni repositorio")
    void bootstrapInvalidIdentityRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> handler.ensureFreshSchedule("current-student", TOKEN, PERIOD, FRESHNESS));
        assertThrows(IllegalArgumentException.class,
                () -> handler.ensureFreshSchedule("  ", TOKEN, PERIOD, FRESHNESS));

        verify(gateway, never()).fetchSchedule(anyString(), anyString());
        verify(repository, never()).save(anyString(), any(ScheduleInterval.class));
    }

    // ─── Resiliencia y Fallback Honesto (Iteración 5) ──────────────────────────

    @Test
    @DisplayName("Pasarela 502 + snapshot completo previo: devuelve snapshot con estado COMPLETE, source LOCAL_SNAPSHOT y freshness STALE")
    void pasarela502_conSnapshotCompleto_devuelveCompleteStaleLocal() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        when(gateway.fetchSchedule(TOKEN, PERIOD))
                .thenThrow(new UpstreamServiceException("La pasarela institucional no está disponible (HTTP 502)."));
        ScheduleInterval completeSnapshot = realInterval().toBuilder()
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .build();
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD))
                .thenReturn(Optional.of(completeSnapshot));

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);
        assertEquals(EnrichmentStatus.COMPLETE, result.getEnrichmentStatus());
        assertEquals(DataSource.LOCAL_SNAPSHOT, result.getSource());
        assertEquals(Freshness.STALE, result.getFreshness());
    }

    @Test
    @DisplayName("Pasarela 502 + snapshot parcial previo: conserva enrichmentStatus PARTIAL")
    void pasarela502_conSnapshotParcial_conservaPartial() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        when(gateway.fetchSchedule(TOKEN, PERIOD))
                .thenThrow(new UpstreamServiceException("La pasarela institucional no está disponible (HTTP 502)."));
        ScheduleInterval partialSnapshot = realInterval().toBuilder()
                .enrichmentStatus(EnrichmentStatus.PARTIAL)
                .build();
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD))
                .thenReturn(Optional.of(partialSnapshot));

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);
        assertEquals(EnrichmentStatus.PARTIAL, result.getEnrichmentStatus());
        assertEquals(DataSource.LOCAL_SNAPSHOT, result.getSource());
        assertEquals(Freshness.STALE, result.getFreshness());
    }

    @Test
    @DisplayName("Pasarela 502 + cold start sin snapshot: propaga el error (Fail-Fast) y no devuelve horario vacío")
    void pasarela502_coldStart_propagaElErrorYNoDevuelveVacio() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        when(gateway.fetchSchedule(TOKEN, PERIOD))
                .thenThrow(new UpstreamServiceException("La pasarela institucional no está disponible (HTTP 502)."));
        when(repository.findByStudentIdAndPeriod(STUDENT, PERIOD))
                .thenReturn(Optional.empty());

        assertThrows(UpstreamServiceException.class,
                () -> handler.getStudentSchedule(STUDENT, PERIOD, TOKEN));
    }

    @Test
    @DisplayName("Pasarela parcial en vivo: guarda y devuelve con freshness STALE")
    void pasarelaParcial_nuncaDevuelveFresh() {
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        ScheduleInterval partial = realInterval().toBuilder()
                .enrichmentStatus(EnrichmentStatus.PARTIAL)
                .build();
        when(gateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(partial);
        when(repository.save(STUDENT, partial)).thenReturn(partial);

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);
        assertEquals(Freshness.STALE, result.getFreshness());
        assertEquals(DataSource.GATEWAY, result.getSource());
    }

    @Test
    @DisplayName("Lectura local-first: snapshot vigente en BD devuelve FRESH sin llamar a la pasarela")
    void localFirst_sinTocarLaPasarela() {
        ScheduleInterval freshToday = realInterval().toBuilder()
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .build();
        when(repository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.of(freshToday));

        ScheduleInterval result = handler.getStudentSchedule(STUDENT, PERIOD, TOKEN);
        assertEquals(Freshness.FRESH, result.getFreshness());
        assertEquals(DataSource.LOCAL_SNAPSHOT, result.getSource());
        verify(gateway, never()).fetchSchedule(anyString(), anyString());
    }
}
