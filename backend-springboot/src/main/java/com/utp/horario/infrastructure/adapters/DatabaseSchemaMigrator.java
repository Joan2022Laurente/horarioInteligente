package com.utp.horario.infrastructure.adapters;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Migrador defensivo de esquema relacional.
 *
 * <p>Hibernate (ddl-auto: update) no modifica el tipo de columnas preexistentes en MySQL
 * cuando cambian de VARCHAR(255) a TEXT. Este componente verifica el motor de base de datos
 * y aplica las sentencias ALTER TABLE necesarias de forma idempotente para evitar errores
 * de truncamiento de datos (com.mysql.cj.jdbc.exceptions.MysqlDataTruncation).</p>
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class DatabaseSchemaMigrator implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        try {
            String dbProduct = jdbcTemplate.execute((ConnectionCallback<String>) conn ->
                    conn.getMetaData().getDatabaseProductName()
            );
            log.info("[DatabaseSchemaMigrator] Motor de base de datos detectado: {}", dbProduct);

            if (dbProduct != null && dbProduct.toLowerCase().contains("mysql")) {
                log.info("[DatabaseSchemaMigrator] Aplicando migraciones seguras a columnas TEXT en MySQL...");
                safeExecute("ALTER TABLE tasks MODIFY title TEXT");
                safeExecute("ALTER TABLE tasks MODIFY evaluation_description TEXT");
                safeExecute("ALTER TABLE tasks MODIFY syllabus_unit TEXT");
                safeExecute("ALTER TABLE tasks MODIFY syllabus_topic TEXT");
                safeExecute("ALTER TABLE tasks MODIFY syllabus_url TEXT");
                safeExecute("ALTER TABLE tasks MODIFY syllabus_markdown_url TEXT");
                safeExecute("ALTER TABLE student_schedules MODIFY last_synced_date DATE NULL");
            }
        } catch (Exception e) {
            log.warn("[DatabaseSchemaMigrator] Advertencia evaluando motor de base de datos: {}", e.getMessage());
        }
    }

    private void safeExecute(String sql) {
        try {
            jdbcTemplate.execute(sql);
            log.info("[DatabaseSchemaMigrator] Ejecutado exitosamente: {}", sql);
        } catch (Exception e) {
            log.warn("[DatabaseSchemaMigrator] Sentencia '{}' omitida o ya migrada: {}", sql, e.getMessage());
        }
    }
}
