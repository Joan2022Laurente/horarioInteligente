package com.utp.horario.application.service.tool;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.dtos.AcademicToolDto.MaterialTextExtractionResult;
import com.utp.horario.application.dtos.AcademicToolDto.TaskDetailResult;
import com.utp.horario.application.dtos.AcademicToolDto.WeekAcademicContextResult;
import com.utp.horario.domain.model.aggregate.StudentProfile;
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
import org.mockito.InjectMocks;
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
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AcademicToolServiceWeekAndMaterialTest {

    private static final String STUDENT = "U23307609";
    private static final String COURSE_CODE = "100000SI58";
    private static final String COURSE_NAME = "DESARROLLO WEB INTEGRADO";
    private static final String SECTION_ID = "sec-999";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Mock
    private IScheduleRepository scheduleRepository;

    @Mock
    private ISyllabusRepository syllabusRepository;

    @Mock
    private IStudentRepository studentRepository;

    @Mock
    private IUtpPortalGateway utpPortalGateway;

    @InjectMocks
    private AcademicToolService toolService;

    @BeforeEach
    void setUp() {
        StudentProfile profile = StudentProfile.builder()
                .studentCode(STUDENT)
                .token("jwt-mock-token")
                .fullName("Estudiante Prueba")
                .build();
        when(studentRepository.findByStudentCode(STUDENT)).thenReturn(Optional.of(profile));

        Course course = Course.builder()
                .code(COURSE_CODE)
                .name(COURSE_NAME)
                .section(SECTION_ID)
                .build();

        ClassSession session = ClassSession.builder()
                .courseCode(COURSE_CODE)
                .courseName(COURSE_NAME)
                .section(SECTION_ID)
                .classroom("Aula 201")
                .building("Pabellón A")
                .startAt(LocalDateTime.of(2026, 11, 21, 14, 15))
                .finishAt(LocalDateTime.of(2026, 11, 21, 16, 30))
                .build();

        ScheduleInterval schedule = ScheduleInterval.builder()
                .periodName("2026 - Ciclo 2 Agosto")
                .startDate(LocalDate.of(2026, 8, 15))
                .endDate(LocalDate.of(2026, 12, 15))
                .courses(List.of(course))
                .classes(List.of(session))
                .enrichmentStatus(EnrichmentStatus.COMPLETE)
                .source(DataSource.GATEWAY)
                .freshness(Freshness.FRESH)
                .build();

        when(scheduleRepository.findByStudentIdAndPeriod(STUDENT, "2026 - Ciclo 2 Agosto"))
                .thenReturn(Optional.of(schedule));
    }

    @Test
    @DisplayName("getWeekContext valida argumentos requeridos defensivamente")
    void getWeekContextValidatesArgumentsDefensively() {
        WeekAcademicContextResult r1 = toolService.getWeekContext("", COURSE_NAME, 7);
        assertNotNull(r1.message());
        assertTrue(r1.message().contains("No se identificó una sesión"));

        WeekAcademicContextResult r2 = toolService.getWeekContext(STUDENT, "", 7);
        assertNotNull(r2.message());
        assertTrue(r2.message().contains("course_query' ausente"));

        WeekAcademicContextResult r3 = toolService.getWeekContext(STUDENT, COURSE_NAME, 0);
        assertNotNull(r3.message());
        assertTrue(r3.message().contains("fuera de rango"));

        WeekAcademicContextResult r4 = toolService.getWeekContext(STUDENT, COURSE_NAME, 19);
        assertNotNull(r4.message());
        assertTrue(r4.message().contains("fuera de rango"));
    }

    @Test
    @DisplayName("getWeekContext procesa respuesta exitosa con syllabus, temas, materiales y tareas")
    void getWeekContextParsesSuccessfulGatewayResponse() throws Exception {
        String json = """
                {
                  "sectionId": "sec-999",
                  "courseCode": "100000SI58",
                  "courseName": "DESARROLLO WEB INTEGRADO",
                  "weekNumber": 7,
                  "syllabus": {
                    "unit": "Unidad 2",
                    "topic": "Arquitectura MCP y APIs REST",
                    "learningAchievement": "Diseña contratos de API desacoplados",
                    "activities": "Taller guiado de Spring Boot",
                    "evaluation": {
                      "type": "PC1",
                      "description": "Práctica Calificada 1",
                      "weightPercent": 20
                    }
                  },
                  "teacherTopics": [
                    {
                      "id": "top-1",
                      "name": "Semana 07 - Sesión 1",
                      "materials": [
                        {
                          "materialId": "mat-101",
                          "type": "DOCUMENT",
                          "title": "Semana 07 - Diapositivas.pdf",
                          "url": "https://utp-prd-upload-file-storage.s3.amazonaws.com/mat101.pdf",
                          "textAvailable": true
                        }
                      ]
                    }
                  ],
                  "tasks": [
                    {
                      "taskId": "task-501",
                      "title": "Avance de Proyecto 1",
                      "deliverables": "Entregar enlace a repositorio",
                      "rubricAvailable": true,
                      "rubric": [
                        {
                          "name": "Calidad del código",
                          "score": 10.0,
                          "description": "Clean Code",
                          "levels": [
                            { "name": "Sobresaliente", "score": 10.0, "description": "Cumple todos los requisitos" }
                          ]
                        }
                      ],
                      "attachments": [
                        {
                          "id": "att-1",
                          "name": "Guía_AP1.pdf",
                          "type": "application/pdf",
                          "size": 102400,
                          "url": "https://s3.amazonaws.com/guia.pdf"
                        }
                      ]
                    }
                  ],
                  "completeness": {
                    "status": "COMPLETE",
                    "gaps": []
                  },
                  "provenance": {
                    "syllabusSource": "SYLLABUS_PDF_OFICIAL",
                    "treeSource": "CLASS_FULL_TREE",
                    "fetchedAt": "2026-11-21T18:00:00Z"
                  }
                }
                """;

        JsonNode responseNode = MAPPER.readTree(json);
        when(utpPortalGateway.fetchWeekContext(anyString(), eq(SECTION_ID), eq(7)))
                .thenReturn(responseNode);

        WeekAcademicContextResult result = toolService.getWeekContext(STUDENT, COURSE_NAME, 7);

        assertNull(result.message());
        assertEquals(7, result.weekNumber());
        assertEquals(COURSE_CODE, result.courseCode());
        assertEquals(SECTION_ID, result.sectionId());

        assertNotNull(result.syllabus());
        assertEquals("Unidad 2", result.syllabus().unit());
        assertEquals("Arquitectura MCP y APIs REST", result.syllabus().topic());
        assertEquals("PC1", result.syllabus().evaluation().type());

        assertEquals(1, result.teacherTopics().size());
        assertEquals("Semana 07 - Sesión 1", result.teacherTopics().get(0).name());
        assertEquals("mat-101", result.teacherTopics().get(0).materials().get(0).materialId());
        assertTrue(result.teacherTopics().get(0).materials().get(0).textAvailable());

        assertEquals(1, result.tasks().size());
        assertEquals("task-501", result.tasks().get(0).taskId());
        assertTrue(result.tasks().get(0).rubricAvailable());
        assertEquals(1, result.tasks().get(0).attachments().size());
        assertEquals("Guía_AP1.pdf", result.tasks().get(0).attachments().get(0).name());

        assertNotNull(result.completeness());
        assertEquals("COMPLETE", result.completeness().status());
    }

    @Test
    @DisplayName("readMaterialText resuelve materialId desde el currículo y extrae texto")
    void readMaterialTextResolvesCurriculumAndExtracts() throws Exception {
        String curriculumJson = """
                {
                  "sectionId": "sec-999",
                  "units": [
                    {
                      "weeks": [
                        {
                          "weekNumber": 7,
                          "topics": [
                            {
                              "name": "Tema 7",
                              "materials": [
                                {
                                  "materialId": "mat-101",
                                  "title": "Semana 07 - Diapositivas.pdf",
                                  "type": "DOCUMENT"
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
                """;

        String extractionJson = """
                {
                  "materialId": "mat-101",
                  "fileName": "Semana 07 - Diapositivas.pdf",
                  "contentType": "application/pdf",
                  "totalPages": 20,
                  "pagesExtracted": "1-5",
                  "totalChars": 3500,
                  "truncated": false,
                  "markdownText": "# Semana 7\\n## Objetivos\\n- Arquitectura de microservicios",
                  "extractionQuality": "GOOD",
                  "warning": null
                }
                """;

        when(utpPortalGateway.fetchSectionCurriculum(anyString(), eq(SECTION_ID)))
                .thenReturn(MAPPER.readTree(curriculumJson));
        when(utpPortalGateway.extractMaterialText(anyString(), eq(SECTION_ID), eq("mat-101"), eq("1-5"), eq(8000)))
                .thenReturn(MAPPER.readTree(extractionJson));

        MaterialTextExtractionResult result = toolService.readMaterialText(
                STUDENT, "Desarrollo Web", "Diapositivas", "1-5", 8000
        );

        assertNull(result.message());
        assertEquals("mat-101", result.materialId());
        assertEquals("Semana 07 - Diapositivas.pdf", result.fileName());
        assertEquals("1-5", result.pagesExtracted());
        assertEquals(3500, result.totalChars());
        assertFalse(result.truncated());
        assertTrue(result.markdownText().contains("Arquitectura de microservicios"));
        assertEquals("GOOD", result.extractionQuality());
    }

    @Test
    @DisplayName("TaskDetailResult incluye rubricAvailable y attachments correctamente")
    void taskDetailIncludesRubricAvailableAndAttachments() throws Exception {
        String taskDetailJson = """
                {
                  "id": "task-77",
                  "title": "Laboratorio 3",
                  "homeworkStatus": "DELIVERED",
                  "rubricAvailable": true,
                  "gradingRubric": [
                    {
                      "name": "Entrega puntual",
                      "score": 5.0,
                      "description": "Fecha límite",
                      "levels": []
                    }
                  ],
                  "attachments": [
                    {
                      "id": "att-99",
                      "name": "rubro_evaluacion.pdf",
                      "type": "application/pdf",
                      "size": 51200,
                      "url": "https://s3.amazonaws.com/rubro.pdf"
                    }
                  ]
                }
                """;

        when(utpPortalGateway.fetchTaskDetail(anyString(), eq(SECTION_ID), eq("task-77")))
                .thenReturn(MAPPER.readTree(taskDetailJson));

        TaskDetailResult result = toolService.getTaskDetail(STUDENT, COURSE_CODE, "task-77");

        assertNotNull(result);
        assertEquals("task-77", result.taskId());
        assertTrue(result.rubricAvailable());
        assertNotNull(result.attachments());
        assertEquals(1, result.attachments().size());
        assertEquals("rubro_evaluacion.pdf", result.attachments().get(0).name());
    }
}
