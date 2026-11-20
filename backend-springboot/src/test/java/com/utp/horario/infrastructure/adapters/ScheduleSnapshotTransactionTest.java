package com.utp.horario.infrastructure.adapters;

import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.infrastructure.entities.ScheduleCourseEntity;
import com.utp.horario.infrastructure.entities.ScheduleSessionEntity;
import com.utp.horario.infrastructure.entities.StudentScheduleEntity;
import com.utp.horario.infrastructure.mappers.ScheduleMapper;
import com.utp.horario.infrastructure.repositories.JPAScheduleRepository;
import com.utp.horario.infrastructure.repositories.ScheduleSessionJpaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ScheduleSnapshotTransactionTest {

    @Mock
    private JPAScheduleRepository jpa;

    @Mock
    private ScheduleSessionJpaRepository sessionJpa;

    @Mock
    private ScheduleMapper mapper;

    @InjectMocks
    private ScheduleSnapshotTransaction transaction;

    private StudentScheduleEntity stale;

    @BeforeEach
    void setUp() {
        stale = StudentScheduleEntity.builder()
                .id("sched-root-01")
                .studentCode("U23238787")
                .periodName("2263")
                .weekNumber(4)
                .totalWeeks(18)
                .startDate(LocalDate.of(2026, 8, 10))
                .endDate(LocalDate.of(2026, 12, 15))
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .lastSyncedDate(LocalDate.of(2026, 9, 1))
                .courses(new LinkedHashSet<>())
                .build();
    }

    @Test
    @DisplayName("Escenario 1: Fresh con courseCode NULL hereda el código enriquecido previo de stale")
    void replaceSnapshotPreservesPreExistingCourseCodesWhenFreshHasNull() {
        // Stale contenía la asignatura con su código de catálogo oficial previo (S72T)
        ScheduleCourseEntity staleCourse = ScheduleCourseEntity.builder()
                .id("c-stale-01")
                .courseName("GESTIÓN DEL SERVICIO TI")
                .courseCode("100000S72T")
                .section("20182")
                .sessions(new LinkedHashSet<>())
                .build();
        stale.getCourses().add(staleCourse);

        // Fresh llega de un enriquecimiento parcial o fallo 502 con courseCode = null
        ScheduleCourseEntity freshCourse = ScheduleCourseEntity.builder()
                .id("c-fresh-01")
                .courseName("GESTIÓN DEL SERVICIO TI")
                .courseCode(null)
                .section("20182")
                .sessions(new LinkedHashSet<>())
                .build();
        ScheduleSessionEntity freshSession = ScheduleSessionEntity.builder()
                .id("s-fresh-01")
                .courseName("GESTIÓN DEL SERVICIO TI")
                .courseCode(null)
                .build();
        freshCourse.getSessions().add(freshSession);

        StudentScheduleEntity fresh = StudentScheduleEntity.builder()
                .id("sched-fresh-01")
                .studentCode("U23238787")
                .periodName("2263")
                .weekNumber(5)
                .totalWeeks(18)
                .startDate(LocalDate.of(2026, 8, 10))
                .endDate(LocalDate.of(2026, 12, 15))
                .lastSyncedDate(null) // Parcial
                .courses(new LinkedHashSet<>(List.of(freshCourse)))
                .build();

        transaction.replaceSnapshot(stale, fresh, new ArrayList<>());

        // Verificaciones
        assertEquals("100000S72T", freshCourse.getCourseCode(),
                "El curso de fresh debe heredar el código previo de stale");
        assertEquals("100000S72T", freshSession.getCourseCode(),
                "La sesión del curso también debe heredar el código de stale");
        assertNotNull(stale.getLastSyncedDate(),
                "Al recuperarse todos los códigos por merge, la fecha de sincronización previa no se degrada a null");
        assertEquals(LocalDate.of(2026, 9, 1), stale.getLastSyncedDate());
        verify(jpa).save(stale);
    }

    @Test
    @DisplayName("Escenario 2: Fresh con código nuevo legítimo no es sobreescrito por el código viejo de stale")
    void replaceSnapshotFavorsLegitimateCodeFromFresh() {
        ScheduleCourseEntity staleCourse = ScheduleCourseEntity.builder()
                .id("c-stale-01")
                .courseName("GESTIÓN DEL SERVICIO TI")
                .courseCode("100000S72T")
                .sessions(new LinkedHashSet<>())
                .build();
        stale.getCourses().add(staleCourse);

        // Fresh llega con código actualizado (ej. cambio a S74T)
        ScheduleCourseEntity freshCourse = ScheduleCourseEntity.builder()
                .id("c-fresh-01")
                .courseName("GESTIÓN DEL SERVICIO TI")
                .courseCode("100000S74T")
                .sessions(new LinkedHashSet<>())
                .build();

        StudentScheduleEntity fresh = StudentScheduleEntity.builder()
                .id("sched-fresh-01")
                .studentCode("U23238787")
                .periodName("2263")
                .weekNumber(5)
                .totalWeeks(18)
                .startDate(LocalDate.of(2026, 8, 10))
                .endDate(LocalDate.of(2026, 12, 15))
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .lastSyncedDate(LocalDate.now())
                .courses(new LinkedHashSet<>(List.of(freshCourse)))
                .build();

        transaction.replaceSnapshot(stale, fresh, new ArrayList<>());

        assertEquals("100000S74T", freshCourse.getCourseCode(),
                "El código nuevo de fresh debe prevalecer sobre el stale");
        assertEquals(LocalDate.now(), stale.getLastSyncedDate());
    }

    @Test
    @DisplayName("Escenario 3: Sesiones huérfanas con courseCode NULL recuperan el código si coincide el nombre en stale")
    void replaceSnapshotEnrichesOrphanRowsFromStale() {
        ScheduleCourseEntity staleCourse = ScheduleCourseEntity.builder()
                .id("c-stale-01")
                .courseName("REDES Y COMUNICACIONES")
                .courseCode("100000SI62")
                .sessions(new LinkedHashSet<>())
                .build();
        stale.getCourses().add(staleCourse);

        ScheduleSessionEntity orphanSession = ScheduleSessionEntity.builder()
                .id("orphan-01")
                .courseName("REDES Y COMUNICACIONES")
                .courseCode(null)
                .build();
        List<ScheduleSessionEntity> orphans = new ArrayList<>(List.of(orphanSession));

        StudentScheduleEntity fresh = StudentScheduleEntity.builder()
                .id("sched-fresh-01")
                .studentCode("U23238787")
                .periodName("2263")
                .courses(new LinkedHashSet<>())
                .build();

        transaction.replaceSnapshot(stale, fresh, orphans);

        assertEquals("100000SI62", orphanSession.getCourseCode(),
                "La sesión huérfana debe enriquecerse a través del catálogo previo de stale");
        verify(sessionJpa).saveAll(orphans);
    }
}
