package com.utp.horario.infrastructure.adapters;

import com.utp.horario.domain.model.value_objects.EnrichmentStatus;
import com.utp.horario.infrastructure.entities.ScheduleCourseEntity;
import com.utp.horario.infrastructure.entities.ScheduleSessionEntity;
import com.utp.horario.infrastructure.entities.StudentScheduleEntity;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Merge de códigos de catálogo de asignaturas entre snapshot previo (stale) y nuevo (fresh).
 * Clase pura sin dependencias de Spring ni JPA para facilitar tests unitarios aislados.
 */
final class CatalogCodeMerger {

    private CatalogCodeMerger() {}

    record Result(int recovered, int unmatched) {
        boolean allMatched() {
            return unmatched == 0;
        }
    }

    record SyncState(EnrichmentStatus status, LocalDate date) {}

    /**
     * Copia códigos de stale a fresh SOLO cuando fresh no trae código.
     * Nunca sobrescribe un código de fresh.
     */
    static Result merge(StudentScheduleEntity stale, StudentScheduleEntity fresh,
                        List<ScheduleSessionEntity> orphans) {
        if (stale == null || stale.getCourses() == null) {
            int un = (fresh != null && fresh.getCourses() != null) ? fresh.getCourses().size() : 0;
            return new Result(0, un);
        }

        Index idx = Index.of(stale.getCourses());
        int recovered = 0;
        int unmatched = 0;

        if (fresh != null && fresh.getCourses() != null) {
            for (ScheduleCourseEntity fc : fresh.getCourses()) {
                ScheduleCourseEntity match = idx.find(fc);
                if (match == null) {
                    unmatched++;
                    continue;
                }
                if (blank(fc.getCourseCode()) && !blank(match.getCourseCode())) {
                    String code = match.getCourseCode().trim();
                    fc.setCourseCode(code);
                    if (fc.getSessions() != null) {
                        for (ScheduleSessionEntity s : fc.getSessions()) {
                            if (blank(s.getCourseCode())) {
                                s.setCourseCode(code);
                            }
                        }
                    }
                    recovered++;
                }
            }
        }

        if (orphans != null) {
            for (ScheduleSessionEntity o : orphans) {
                if (!blank(o.getCourseCode())) continue;
                ScheduleCourseEntity m = idx.uniqueByName(o.getCourseName());
                if (m != null && !blank(m.getCourseCode())) {
                    o.setCourseCode(m.getCourseCode().trim());
                }
            }
        }

        return new Result(recovered, unmatched);
    }

    /**
     * lastSyncedDate depende SOLO del estado de enriquecimiento, nunca de cuántos cursos tienen código.
     * - fresh COMPLETE            -> COMPLETE, fecha de fresh.
     * - fresh PARTIAL, pero stale era COMPLETE y todos los cursos de fresh ya existían en stale
     *   (no hay cursos nuevos sin catalogar) -> se conserva COMPLETE con la fecha de stale.
     * - en otro caso              -> PARTIAL, fecha null.
     */
    static SyncState resolveSyncState(EnrichmentStatus freshStatus, LocalDate freshDate,
                                      EnrichmentStatus staleStatus, LocalDate staleDate,
                                      boolean allMatched) {
        if (freshStatus == EnrichmentStatus.COMPLETE) {
            return new SyncState(EnrichmentStatus.COMPLETE, freshDate);
        }
        if (staleStatus == EnrichmentStatus.COMPLETE && staleDate != null && allMatched) {
            return new SyncState(EnrichmentStatus.COMPLETE, staleDate);
        }
        return new SyncState(EnrichmentStatus.PARTIAL, null);
    }

    // ---------- índice: sección > classNumber > nombre (solo si es inequívoco) ----------
    static record Index(Map<String, ScheduleCourseEntity> bySection,
                        Map<String, ScheduleCourseEntity> byClass,
                        Map<String, List<ScheduleCourseEntity>> byName) {

        static Index of(Collection<ScheduleCourseEntity> courses) {
            var sec = new HashMap<String, ScheduleCourseEntity>();
            var cls = new HashMap<String, ScheduleCourseEntity>();
            var nam = new HashMap<String, List<ScheduleCourseEntity>>();
            if (courses != null) {
                for (ScheduleCourseEntity c : courses) {
                    if (!blank(c.getSectionId()))   sec.putIfAbsent(c.getSectionId().trim(), c);
                    if (!blank(c.getClassNumber())) cls.putIfAbsent(c.getClassNumber().trim(), c);
                    if (!blank(c.getCourseName())) {
                        nam.computeIfAbsent(norm(c.getCourseName()), k -> new ArrayList<>()).add(c);
                    }
                }
            }
            return new Index(sec, cls, nam);
        }

        ScheduleCourseEntity find(ScheduleCourseEntity c) {
            if (!blank(c.getSectionId())) {
                var m = bySection.get(c.getSectionId().trim());
                if (m != null) return m;
            }
            if (!blank(c.getClassNumber())) {
                var m = byClass.get(c.getClassNumber().trim());
                if (m != null) return m;
            }
            var m = uniqueByName(c.getCourseName());
            // Misma materia pero secciones distintas conocidas => es otro curso (p. ej. laboratorio nuevo)
            if (m != null && !blank(c.getSectionId()) && !blank(m.getSectionId())
                    && !c.getSectionId().trim().equals(m.getSectionId().trim())) {
                return null;
            }
            return m;
        }

        ScheduleCourseEntity uniqueByName(String name) {
            if (blank(name)) return null;
            var list = byName.get(norm(name));
            return (list != null && list.size() == 1) ? list.get(0) : null;
        }
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String norm(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }
}
