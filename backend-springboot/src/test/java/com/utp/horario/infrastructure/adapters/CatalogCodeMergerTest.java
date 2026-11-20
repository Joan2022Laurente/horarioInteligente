package com.utp.horario.infrastructure.adapters;

import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.infrastructure.entities.ScheduleCourseEntity;
import com.utp.horario.infrastructure.entities.StudentScheduleEntity;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CatalogCodeMergerTest {

    private ScheduleCourseEntity course(String name, String code, String section, String classNo) {
        return ScheduleCourseEntity.builder()
                .id(UUID.randomUUID().toString())
                .courseName(name)
                .courseCode(code)
                .section(section)
                .sectionId(section)
                .classNumber(classNo)
                .sessions(new LinkedHashSet<>())
                .build();
    }

    private StudentScheduleEntity schedule(ScheduleCourseEntity... cs) {
        return StudentScheduleEntity.builder()
                .courses(new LinkedHashSet<>(List.of(cs)))
                .build();
    }

    @Test
    @DisplayName("Cursos con mismo nombre pero distinta sección: cada uno recupera su propio código")
    void mismoNombreDistintaSeccion_cadaUnoRecuperaSuPropioCodigo() {
        var stale = schedule(
                course("FÍSICA", "100000S11T", "sec-teo", "111"),
                course("FÍSICA", "100000S11L", "sec-lab", "112")
        );
        var fTeo = course("FÍSICA", null, "sec-teo", "111");
        var fLab = course("FÍSICA", null, "sec-lab", "112");
        var r = CatalogCodeMerger.merge(stale, schedule(fTeo, fLab), List.of());

        assertEquals("100000S11T", fTeo.getCourseCode());
        assertEquals("100000S11L", fLab.getCourseCode());
        assertTrue(r.allMatched());
    }

    @Test
    @DisplayName("Nombre ambiguo sin claves de sección no adivina ni contamina")
    void nombreAmbiguoSinClavesDeSeccion_noAdivina() {
        var stale = schedule(
                course("FÍSICA", "100000S11T", "sec-teo", "111"),
                course("FÍSICA", "100000S11L", "sec-lab", "112")
        );
        var f = course("FÍSICA", null, null, null);
        var r = CatalogCodeMerger.merge(stale, schedule(f), List.of());

        assertNull(f.getCourseCode());
        assertEquals(1, r.unmatched());
    }

    @Test
    @DisplayName("Laboratorio nuevo con mismo nombre no hereda el código de la teoría")
    void laboratorioNuevoConMismoNombre_noHeredaElCodigoDeLaTeoria() {
        var stale = schedule(course("FÍSICA", "100000S11T", "sec-teo", "111"));
        var fLab = course("FÍSICA", null, "sec-lab", "999");
        var r = CatalogCodeMerger.merge(stale, schedule(fLab), List.of());

        assertNull(fLab.getCourseCode());
        assertFalse(r.allMatched());
    }

    @Test
    @DisplayName("Código de fresh nunca se sobrescribe por dato anterior")
    void codigoDeFreshNuncaSeSobrescribe() {
        var stale = schedule(course("GESTIÓN TI", "100000S74T", "sec-1", "1"));
        var f = course("GESTIÓN TI", "100000S72T", "sec-1", "1");
        CatalogCodeMerger.merge(stale, schedule(f), List.of());
        assertEquals("100000S72T", f.getCourseCode());
    }

    @Test
    @DisplayName("Electivo sin código conocido en stale no impide allMatched")
    void electivoSinCodigoConocidoEnStale_noImpideAllMatched() {
        var stale = schedule(course("ELECTIVO X", null, "sec-e", "5"));
        var r = CatalogCodeMerger.merge(stale, schedule(course("ELECTIVO X", null, "sec-e", "5")), List.of());
        assertTrue(r.allMatched());
    }

    // --- Resolución de estado de sincronización (SyncState) ---
    private static final LocalDate HOY = LocalDate.of(2026, 11, 20);
    private static final LocalDate AYER = HOY.minusDays(1);

    @Test
    @DisplayName("Fresh COMPLETE sella hoy")
    void freshComplete_selloHoy() {
        var s = CatalogCodeMerger.resolveSyncState(EnrichmentStatus.COMPLETE, HOY, EnrichmentStatus.PARTIAL, null, false);
        assertEquals(new CatalogCodeMerger.SyncState(EnrichmentStatus.COMPLETE, HOY), s);
    }

    @Test
    @DisplayName("Fresh PARTIAL con stale COMPLETE sin cursos nuevos conserva estado y fecha de stale")
    void freshPartial_staleComplete_sinCursosNuevos_conservaEstadoYFechaDeStale() {
        var s = CatalogCodeMerger.resolveSyncState(EnrichmentStatus.PARTIAL, null, EnrichmentStatus.COMPLETE, AYER, true);
        assertEquals(new CatalogCodeMerger.SyncState(EnrichmentStatus.COMPLETE, AYER), s);
    }

    @Test
    @DisplayName("Fresh PARTIAL con cursos nuevos degrada a PARTIAL sin fecha")
    void freshPartial_conCursosNuevos_degradaAPartialSinFecha() {
        var s = CatalogCodeMerger.resolveSyncState(EnrichmentStatus.PARTIAL, null, EnrichmentStatus.COMPLETE, AYER, false);
        assertEquals(new CatalogCodeMerger.SyncState(EnrichmentStatus.PARTIAL, null), s);
    }
}
