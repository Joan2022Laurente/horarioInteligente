package com.utp.horario.application.service.tool;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

public class AcademicToolRegistry {

    /**
     * Clave canónica del parámetro de búsqueda de curso, tal y como se declara en el
     * JSON Schema de {@code get_syllabus_details}.
     */
    public static final String COURSE_QUERY_PARAM = "course_query";

    /**
     * Alias histórico aceptado por compatibilidad con clientes MCP antiguos.
     * No forma parte del JSON Schema público: el LLM solo debe emitir {@code course_query}.
     */
    public static final String COURSE_CODE_ALIAS_PARAM = "course_code";

    /**
     * Resuelve la consulta de curso desde los argumentos de una invocación de herramienta.
     * Centraliza la lectura de {@code course_query} y su alias {@code course_code} para que
     * el orquestador y el servidor MCP no diverjan en el contrato.
     *
     * @param args argumentos de la herramienta (puede ser {@code null})
     * @return la consulta de curso, o cadena vacia si no se proporciono ningun valor
     */
    public static String resolveCourseQuery(JsonNode args) {
        if (args == null) {
            return "";
        }
        if (args.hasNonNull(COURSE_QUERY_PARAM)) {
            return args.path(COURSE_QUERY_PARAM).asText();
        }
        if (args.hasNonNull(COURSE_CODE_ALIAS_PARAM)) {
            return args.path(COURSE_CODE_ALIAS_PARAM).asText();
        }
        return "";
    }

    /**
     * @return los nombres de las herramientas soportadas por el servidor MCP.
     */
    public static List<String> getSupportedToolNames() {
        return getOpenAiToolDefinitions().stream()
                .map(def -> String.valueOf(((Map<?, ?>) def.get("function")).get("name")))
                .toList();
    }

    /**
     * Verifica si una herramienta forma parte del contrato publicado por el servidor MCP.
     *
     * @param toolName nombre de la herramienta solicitada
     * @return {@code true} si la herramienta existe en el registro
     */
    public static boolean isSupportedTool(String toolName) {
        if (toolName == null || toolName.isBlank()) {
            return false;
        }
        return getSupportedToolNames().contains(toolName.trim());
    }

    public static List<Map<String, Object>> getOpenAiToolDefinitions() {
        return List.of(
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_today_schedule",
                                "description", "Obtiene las clases programadas del estudiante para una fecha determinada (pabellón, aula, horario y docente).",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "date", Map.of("type", "string", "description", "Fecha en formato ISO YYYY-MM-DD. Opcional, por defecto hoy.")
                                        )
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_enrolled_courses",
                                "description", "Lista todos los cursos matriculados del estudiante con su código oficial y nombre completo.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of()
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_syllabus_details",
                                "description", "Obtiene el sílabo oficial (evaluaciones, fórmula, temas). Acepta el código oficial (ej. 100000ST61) O el nombre del curso en lenguaje natural (ej. 'desarrollo web', 'cloud', 'gestión ti').",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "course_query", Map.of("type", "string", "description", "Nombre del curso o código exacto. NO inventes abreviaturas de 2 letras."),
                                                "week", Map.of("type", "integer", "description", "Semana lectiva (1 a 18) que se desea consultar. Omitirlo devuelve el sílabo completo; es la forma recomendada cuando el estudiante pregunta por 'esta semana' o 'la semana actual'.")
                                        ),
                                        "required", List.of("course_query")
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_upcoming_evaluations",
                                "description", "Lista las evaluaciones (PC, APF, exámenes) programadas para los cursos del estudiante. Cubre desde la semana actual hasta tres semanas posteriores (inclusive).",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "current_week", Map.of("type", "integer", "description", "Número de semana académica actual del ciclo (1 a 18).")
                                        ),
                                        "required", List.of("current_week")
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_remaining_classes_today",
                                "description", "Obtiene de forma determinista las clases académicas que aún quedan por cursar en el día de hoy (o en curso en este momento), enriquecidas automáticamente con los temas oficiales del sílabo correspondientes a la semana lectiva actual, actividades previstas, enlaces de Zoom y evaluaciones programadas.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "date", Map.of("type", "string", "description", "Fecha en formato ISO YYYY-MM-DD. Opcional, por defecto el día de hoy en America/Lima."),
                                                "time", Map.of("type", "string", "description", "Hora en formato HH:mm (24h). Opcional, por defecto la hora actual en America/Lima.")
                                        )
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_course_tasks_and_activities",
                                "description", "Obtiene todas las tareas, actividades calificadas, foros y entregables de un curso específico del estudiante. Permite correlacionar con rubros de evaluación del sílabo (ej. Nota de Participación 'PA', Tareas Académicas 'TA', Prácticas Calificadas 'PC'), identificando qué actividades corresponden al promedio, cuáles ya fueron entregadas o calificadas, cuáles están pendientes o atrasadas de semanas anteriores, y cuáles corresponden a la semana lectiva actual.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "course_query", Map.of("type", "string", "description", "Nombre del curso o código oficial exacto (ej. 'Desarrollo Web Integrado' o '100000SI58')."),
                                                "evaluation_type", Map.of("type", "string", "description", "Rubro o tipo de evaluación a consultar (ej. 'PA' para Participación, 'TA' para Tareas Académicas, 'PC' para Prácticas Calificadas, 'TODAS'). Opcional."),
                                                "status", Map.of("type", "string", "description", "Filtro por estado de entrega: 'ALL' (todas), 'PENDING' (pendientes/no entregadas), 'DELIVERED' (entregadas). Opcional.")
                                        ),
                                        "required", List.of("course_query")
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_task_detail",
                                "description", "Obtiene la especificación y detalle completo de una tarea o evaluación académica: consigna completa en Markdown, orientaciones, formatos de entrega admitidos, fechas límites y rúbrica de evaluación detallada por criterios y niveles de desempeño.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "course_query", Map.of("type", "string", "description", "Nombre del curso o código oficial exacto (ej. 'Desarrollo Web Integrado' o '100000SI58')."),
                                                "task_query", Map.of("type", "string", "description", "Título, nombre o identificador de la tarea/actividad a consultar (ej. 'Avance de Portafolio 2', 'Foro de debate 1', 'S07').")
                                        ),
                                        "required", List.of("course_query", "task_query")
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "search_marketplace",
                                "description", "Busca productos de segunda mano, tecnología, libros o servicios de tutoría 1 a 1 ofrecidos por compañeros en el Marketplace estudiantil UTP.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "query", Map.of("type", "string", "description", "Término de búsqueda (ej. 'desarrollo web', 'calculadora', 'mouse', 'cálculo'). Opcional."),
                                                "type", Map.of("type", "string", "description", "Tipo de ítem: 'PRODUCT' (producto físico) o 'SERVICE' (tutoría/asesoría). Opcional."),
                                                "category", Map.of("type", "string", "description", "Categoría del ítem: 'TUTORING', 'SECOND_HAND_TECH', 'PRINTING_SUPPLIES', 'SNACKS_FOOD', etc. Opcional.")
                                        )
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "get_week_context",
                                "description", "Obtiene el contexto académico integral de una semana específica de un curso (1 a 18): temas y logros oficiales del sílabo, temas de clase subidos por el docente con sus materiales didácticos disponibles (documentos, enlaces, diapositivas), y tareas/evaluaciones programadas con sus especificaciones, adjuntos y rúbricas. Ideal para planificar el estudio, generar prácticas semanales o resumir la materia.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "course_query", Map.of("type", "string", "description", "Nombre del curso o código oficial exacto (ej. 'Desarrollo Web Integrado' o '100000SI58')."),
                                                "week_number", Map.of("type", "integer", "description", "Número de semana lectiva a consultar (1 a 18).")
                                        ),
                                        "required", List.of("course_query", "week_number")
                                )
                        )
                ),
                Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", "read_material_text",
                                "description", "Extrae y lee de forma determinista el texto estructurado en Markdown de un material o documento didáctico subido por el docente (ej. diapositivas PDF, lecturas). Permite acotar por rango de páginas y límite de caracteres para optimizar el contexto. El servidor extrae el texto del documento original sin pasarlo por LLMs.",
                                "parameters", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "course_query", Map.of("type", "string", "description", "Nombre del curso o código oficial exacto."),
                                                "material_query", Map.of("type", "string", "description", "Nombre, título o ID del material/documento a leer (ej. 'Semana 07 - Diapositivas.pdf' o el materialId obtenido con get_week_context)."),
                                                "pages", Map.of("type", "string", "description", "Rango de páginas a extraer (ej. '1-10', '5', 'all'). Por defecto '1-10'."),
                                                "max_chars", Map.of("type", "integer", "description", "Límite máximo de caracteres de texto a retornar. Por defecto 12000.")
                                        ),
                                        "required", List.of("course_query", "material_query")
                                )
                        )
                )
        );
    }
}
