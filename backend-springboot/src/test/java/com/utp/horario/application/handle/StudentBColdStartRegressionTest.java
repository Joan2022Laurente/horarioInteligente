package com.utp.horario.application.handle;

import com.utp.horario.application.command.GenerateScheduleCommand;
import com.utp.horario.application.dtos.AcademicToolDto;
import com.utp.horario.application.service.tool.AcademicToolService;
import com.utp.horario.domain.model.exceptions.UpstreamServiceException;
import com.utp.horario.domain.model.repositories.IScheduleRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.ISyllabusRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import com.utp.horario.domain.model.value_objects.ClassSession;
import com.utp.horario.domain.model.value_objects.Course;
import com.utp.horario.domain.model.value_objects.DataSource;
import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.domain.model.value_objects.Freshness;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Test de regresión integral para el caso de uso real de la Estudiante B (Jhade Aquino, U23238787):
 * Valida que el cold-start (primer inicio de sesión), el enriquecimiento de sus cursos del ciclo 8
 * y la consulta del horario del día jueves 2026-11-19 funcionen al 100% sin retornar 0 clases ni códigos nulos.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class StudentBColdStartRegressionTest {

    private static final String STUDENT_B = "U23238787";
    private static final String PERIOD = "2026 - Ciclo 2 Agosto";
    private static final String TOKEN = "Bearer valid-student-b-token";
    private static final LocalDate JUEVES_19 = LocalDate.of(2026, 11, 19);

    @Mock
    private IScheduleRepository scheduleRepository;

    @Mock
    private IUtpPortalGateway utpPortalGateway;

    @Mock
    private ISyllabusRepository syllabusRepository;

    @Mock
    private IStudentRepository studentRepository;

    private GenerateScheduleCommandHandler commandHandler;
    private AcademicToolService academicToolService;

    @BeforeEach
    void setUp() {
        commandHandler = new GenerateScheduleCommandHandler(scheduleRepository, utpPortalGateway);
        academicToolService = new AcademicToolService(
                scheduleRepository,
                syllabusRepository,
                studentRepository,
                utpPortalGateway,
                new com.fasterxml.jackson.databind.ObjectMapper()
        );
    }

    /**
     * Fixture del horario oficial de la Estudiante B con sus 6 cursos de ciclo 8 y
     * sus 3 clases programadas para el jueves 19 de noviembre de 2026.
     */
    private ScheduleInterval buildStudentBOfficialSchedule() {
        List<Course> courses = List.of(
                Course.builder().code("100000S72T").name("GESTIÓN DEL SERVICIO TI").section("45336").build(),
                Course.builder().code("100000ST61").name("DESARROLLO WEB INTEGRADO").section("34374").build(),
                Course.builder().code("100000SI69").name("TEORÍA DE SISTEMAS").section("34376").build(),
                Course.builder().code("100000SI66").name("LIDERAZGO Y GESTIÓN DE EQUIPOS").section("34366").build(),
                Course.builder().code("100000S73T").name("HERRAMIENTAS DE PROTOTIPADO").section("32559").build(),
                Course.builder().code("100000S61T").name("HERRAMIENTAS DE DESARROLLO").section("34375").build()
        );

        List<ClassSession> classes = List.of(
                // Clase 1 del jueves 19: Liderazgo y Gestión de Equipos (08:30 - 10:00)
                ClassSession.builder()
                        .courseCode("100000SI66")
                        .courseName("LIDERAZGO Y GESTIÓN DE EQUIPOS")
                        .section("34366")
                        .classroom("A0909")
                        .building("Sede Pacífico")
                        .startAt(LocalDateTime.of(2026, 11, 19, 8, 30))
                        .finishAt(LocalDateTime.of(2026, 11, 19, 10, 0))
                        .build(),

                // Clase 2 del jueves 19: Teoría de Sistemas (10:15 - 11:45)
                ClassSession.builder()
                        .courseCode("100000SI69")
                        .courseName("TEORÍA DE SISTEMAS")
                        .section("34376")
                        .classroom("A0814")
                        .building("Sede Arequipa")
                        .startAt(LocalDateTime.of(2026, 11, 19, 10, 15))
                        .finishAt(LocalDateTime.of(2026, 11, 19, 11, 45))
                        .build(),

                // Clase 3 del jueves 19: Desarrollo Web Integrado (12:00 - 14:15)
                ClassSession.builder()
                        .courseCode("100000ST61")
                        .courseName("DESARROLLO WEB INTEGRADO")
                        .section("34374")
                        .classroom("C0507")
                        .building("Sede Central")
                        .startAt(LocalDateTime.of(2026, 11, 19, 12, 0))
                        .finishAt(LocalDateTime.of(2026, 11, 19, 14, 15))
                        .build()
        );

        return ScheduleInterval.builder()
                .id("sched-" + STUDENT_B)
                .periodName(PERIOD)
                .startDate(LocalDate.of(2026, 8, 10))
                .endDate(LocalDate.of(2026, 12, 13))
                .weekNumber(15)
                .courses(courses)
                .classes(classes)
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .source(DataSource.GATEWAY)
                .freshness(Freshness.FRESH)
                .snapshotDate(LocalDate.now())
                .build();
    }

    @Test
    @DisplayName("Cold-Start: Estudiante B sincroniza por primera vez -> BD vacía -> Guarda 6 cursos con códigos oficiales")
    void coldStartSyncSavesCompleteScheduleWithCurriculumCodes() {
        ScheduleInterval official = buildStudentBOfficialSchedule();
        when(utpPortalGateway.fetchSchedule(TOKEN, PERIOD)).thenReturn(official);
        when(scheduleRepository.save(eq(STUDENT_B), any(ScheduleInterval.class))).thenReturn(official);

        GenerateScheduleCommand command = GenerateScheduleCommand.builder()
                .studentId(STUDENT_B)
                .period(PERIOD)
                .token(TOKEN)
                .build();

        ScheduleInterval result = commandHandler.handle(command);

        assertNotNull(result);
        assertEquals(EnrichmentStatus.COMPLETE, result.getEnrichmentStatus());
        assertEquals(DataSource.GATEWAY, result.getSource());
        assertEquals(Freshness.FRESH, result.getFreshness());
        assertEquals(6, result.getCourses().size());

        // Verificación estricta de ausencia de contaminación con Joan (100000S74T)
        Course tiCourse = result.getCourses().stream()
                .filter(c -> c.getName().toUpperCase().contains("GESTI"))
                .findFirst().orElseThrow();
        assertEquals("100000S72T", tiCourse.getCode(),
                "Para la Estudiante B, Gestión del Servicio TI DEBE ser 100000S72T, NO 100000S74T");

        verify(scheduleRepository).save(STUDENT_B, official);
    }

    @Test
    @DisplayName("Vista Hoy: Para la fecha 2026-11-19 (jueves) ya NO devuelve 0 clases, sino sus 3 clases reales")
    void todayScheduleForThursdayReturns3ClassesInsteadOfZero() {
        ScheduleInterval persisted = buildStudentBOfficialSchedule();
        when(scheduleRepository.findByStudentIdAndPeriod(STUDENT_B, PERIOD)).thenReturn(Optional.of(persisted));

        AcademicToolDto.DayScheduleResult todayResult = academicToolService.getTodaySchedule(STUDENT_B, JUEVES_19.toString());

        assertNotNull(todayResult);
        assertEquals(3, todayResult.totalClasses(), "El jueves 19 de noviembre debe devolver exactamente 3 clases");
        assertNull(todayResult.message(), "No debe tener mensaje de 'día libre'");

        List<String> names = todayResult.classes().stream().map(AcademicToolDto.ClassSessionDto::courseName).toList();
        assertTrue(names.contains("LIDERAZGO Y GESTIÓN DE EQUIPOS"));
        assertTrue(names.contains("TEORÍA DE SISTEMAS"));
        assertTrue(names.contains("DESARROLLO WEB INTEGRADO"));

        // Verificar que cada clase en la vista Hoy tenga su courseCode oficial no nulo
        for (var cls : todayResult.classes()) {
            assertNotNull(cls.courseCode(), "Ninguna clase debe tener courseCode nulo");
            assertFalse(cls.courseCode().isBlank(), "Ninguna clase debe tener courseCode vacío");
        }
    }

    @Test
    @DisplayName("Cursos Matriculados: devuelve las 6 asignaturas del ciclo 8 con todos sus códigos resueltos")
    void enrolledCoursesReturnsAll6CoursesWithCodes() {
        ScheduleInterval persisted = buildStudentBOfficialSchedule();
        when(scheduleRepository.findByStudentIdAndPeriod(STUDENT_B, PERIOD)).thenReturn(Optional.of(persisted));

        AcademicToolDto.EnrolledCoursesResult result = academicToolService.getEnrolledCourses(STUDENT_B);

        assertNotNull(result);
        assertEquals(6, result.totalCourses(), "Debe devolver los 6 cursos de carrera");
        assertTrue(result.courses().stream().noneMatch(c -> c.courseCode() == null || c.courseCode().isBlank()),
                "Ningún curso debe tener courseCode nulo ni en blanco");
    }

    @Test
    @DisplayName("Lectura Local-First posterior: no toca la pasarela UTP y devuelve FRESH")
    void subsequentReadIsLocalFirstWithoutHittingGateway() {
        ScheduleInterval freshPersisted = buildStudentBOfficialSchedule().toBuilder()
                .snapshotDate(LocalDate.now())
                .build();
        when(scheduleRepository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT_B), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.of(freshPersisted));

        ScheduleInterval result = commandHandler.getStudentSchedule(STUDENT_B, PERIOD, TOKEN);

        assertNotNull(result);
        assertEquals(DataSource.LOCAL_SNAPSHOT, result.getSource());
        assertEquals(Freshness.FRESH, result.getFreshness());
        verify(utpPortalGateway, never()).fetchSchedule(any(), any());
    }

    @Test
    @DisplayName("Degradación Honesta si la pasarela cae a 502: conserva el snapshot de MySQL con STALE y NO se queda en blanco")
    void gatewayOutageDegradesHonestlyToStaleSnapshotWithoutBlankScreen() {
        ScheduleInterval existingInDb = buildStudentBOfficialSchedule();
        when(scheduleRepository.findByStudentIdAndPeriodSyncedSince(eq(STUDENT_B), eq(PERIOD), any(LocalDate.class)))
                .thenReturn(Optional.empty()); // No sincronizado hoy
        when(utpPortalGateway.fetchSchedule(TOKEN, PERIOD))
                .thenThrow(new UpstreamServiceException("502 Bad Gateway"));
        when(scheduleRepository.findByStudentIdAndPeriod(STUDENT_B, PERIOD))
                .thenReturn(Optional.of(existingInDb));

        ScheduleInterval result = commandHandler.getStudentSchedule(STUDENT_B, PERIOD, TOKEN);

        assertNotNull(result);
        assertEquals(DataSource.LOCAL_SNAPSHOT, result.getSource());
        assertEquals(Freshness.STALE, result.getFreshness());
        assertEquals(6, result.getCourses().size(), "Conserva sus 6 cursos de ciclo 8");
        assertEquals(3, result.getClasses().size(), "Conserva sus clases programadas");
        assertEquals(EnrichmentStatus.COMPLETE, result.getEnrichmentStatus(), "Conserva su estado de enriquecimiento previo");
    }
}
