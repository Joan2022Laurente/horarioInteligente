package com.utp.horario.application.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IStudyBeaconRepository;
import com.utp.horario.interfaces.rest.dto.FreeWindowDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Caso de uso de Networking Universitario (Fase 1.0): Mesas de Estudio
 * (Study Beacons) y Matching Dual de compañeros.
 *
 * <p>Solo orquesta puertos de dominio. Los invariantes de negocio viven en los
 * agregados: la capacidad y los estados de una mesa son responsabilidad de
 * {@code StudyBeacon.join()}, la elegibilidad de un candidato de
 * {@code StudentNetworkingProfile.isEligibleForMatching()}. Aquí solo se
 * establece el orden del ciclo.</p>
 *
 * <p>Honestidad de datos: los nombres, sedes y carreras provienen del
 * {@code StudentProfile} persistido por el bootstrap; cuando el nombre falta se
 * usa el código institucional real, nunca una identidad inventada.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NetworkingApplicationService {

    private static final int MIN_MAX_COLLABORATORS = 2;
    private static final int MAX_ALLOWED_COLLABORATORS = 10;
    private static final int BEACON_TTL_HOURS = 3;
    private static final java.util.Set<String> BEACON_CATEGORIES =
            java.util.Set.of("ESTUDIO", "PROYECTO", "SOCIAL", "CAFE");

    private final IStudyBeaconRepository beaconRepository;
    private final INetworkingProfileRepository networkingProfileRepository;
    private final IStudentRepository studentRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // ─── Mesas de Estudio (Study Beacons) ─────────────────────────────────────

    /**
     * Mesas activas visibles para el listado; las mesas ACTIVE cuyo {@code expires_at}
     * ya venció se marcan EXPIRED (sweep de honestidad sobre el estado persistido).
     */
    public List<StudyBeacon> listActiveBeacons(String campus) {
        List<StudyBeacon> active = new ArrayList<>(beaconRepository.findActiveByCampus(campus));
        LocalDateTime now = LocalDateTime.now();
        List<StudyBeacon> expired = active.stream()
                .filter(beacon -> isActive(beacon) && beacon.getExpiresAt() != null && beacon.getExpiresAt().isBefore(now))
                .collect(Collectors.toList());

        for (StudyBeacon beacon : expired) {
            beacon.setStatus("EXPIRED");
            beaconRepository.update(beacon);
        }
        active.removeAll(expired);
        return active;
    }

    /** Crea una mesa de estudio con el estudiante autenticado como anfitrión. */
    public StudyBeacon createBeacon(String hostId, String requestedCampus, String category,
                                    String locationName, String courseName, String sectionCode,
                                    String objective, Integer maxCollaborators) {
        return createBeacon(hostId, requestedCampus, category, locationName, courseName, sectionCode,
                objective, maxCollaborators, null, null, null);
    }

    /** Crea una mesa ligada opcionalmente a una evaluación oficial (preparación). */
    public StudyBeacon createBeacon(String hostId, String requestedCampus, String category,
                                    String locationName, String courseName, String sectionCode,
                                    String objective, Integer maxCollaborators,
                                    String evaluationCode, String evaluationName, String evaluationDate) {
        if (hostId == null || hostId.isBlank()) {
            throw new IllegalArgumentException("Identidad del anfitrión no disponible para crear la mesa.");
        }
        if (courseName == null || courseName.isBlank()) {
            throw new IllegalArgumentException("La asignatura es obligatoria para crear la mesa de estudio.");
        }
        if (locationName == null || locationName.isBlank()) {
            throw new IllegalArgumentException("La ubicación en campus es obligatoria para crear la mesa de estudio.");
        }

        if (maxCollaborators == null) {
            throw new IllegalArgumentException("El aforo de la mesa es obligatorio.");
        }
        int effectiveMax = maxCollaborators;
        if (effectiveMax < MIN_MAX_COLLABORATORS || effectiveMax > MAX_ALLOWED_COLLABORATORS) {
            throw new IllegalArgumentException("El aforo de la mesa debe estar entre "
                    + MIN_MAX_COLLABORATORS + " y " + MAX_ALLOWED_COLLABORATORS + " integrantes.");
        }

        String hostCode = hostId.trim().toUpperCase();
        StudentProfile host = studentRepository.findByStudentCode(hostCode).orElse(null);

        String resolvedCampus = firstNonBlank(host != null ? host.getCampus() : null, requestedCampus);
        if (resolvedCampus == null) {
            throw new IllegalArgumentException("No se pudo determinar la sede de la mesa; sincroniza tu horario institucional primero.");
        }

        String hostName = firstNonBlank(host != null ? host.getFullName() : null, hostCode);
        String hostAvatar = initialLetter(hostName);
        String normalizedCategory = category == null || category.isBlank()
                ? "ESTUDIO"
                : category.trim().toUpperCase();
        if (!BEACON_CATEGORIES.contains(normalizedCategory)) {
            throw new IllegalArgumentException("Categoría de reunión no válida: " + category);
        }

        StudyBeacon beacon = StudyBeacon.builder()
                .id("bcn_" + hostCode + "_" + System.currentTimeMillis())
                .hostId(hostCode)
                .hostName(hostName)
                .hostAvatar(hostAvatar)
                .campus(resolvedCampus)
                .category(normalizedCategory)
                .locationName(locationName.trim())
                .courseName(courseName.trim())
                .sectionCode(trimToNull(sectionCode))
                .objective(trimToNull(objective))
                .evaluationCode(trimToNull(evaluationCode))
                .evaluationName(trimToNull(evaluationName))
                .evaluationDate(trimToNull(evaluationDate))
                .maxCollaborators(effectiveMax)
                .currentCollaborators(1)
                .memberCodes(new java.util.LinkedHashSet<>(java.util.Set.of(hostCode)))
                .status("ACTIVE")
                .expiresAt(LocalDateTime.now().plusHours(BEACON_TTL_HOURS))
                .createdAt(LocalDateTime.now())
                .build();

        StudyBeacon saved = beaconRepository.save(beacon);
        log.info("[Networking] Mesa de estudio creada [{}] por [{}] en [{}] ({}): {}",
                saved.getId(), saved.getHostId(), saved.getCampus(), saved.getLocationName(), saved.getCourseName());
        return saved;
    }

    /**
     * El estudiante autenticado se une a la mesa. La transición de capacidad y
     * el estado FULL los decide el agregado ({@code StudyBeacon.join()}); este
     * caso de uso persiste el resultado y traduce el rechazo a error de negocio.
     */
    public StudyBeacon joinBeacon(String beaconId, String studentId) {
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("Identidad del estudiante no disponible para unirse a la mesa.");
        }
        StudyBeacon beacon = beaconRepository.findById(beaconId)
                .orElseThrow(() -> new IllegalArgumentException("Mesa de estudio no encontrada."));

        // Sweep de expiración previo a intentar el join (evita unirse a mesas vencidas).
        if (isActive(beacon) && beacon.getExpiresAt() != null && LocalDateTime.now().isAfter(beacon.getExpiresAt())) {
            beacon.setStatus("EXPIRED");
            beaconRepository.update(beacon);
        }

        if (beacon.isHost(studentId)) {
            throw new IllegalArgumentException("Ya eres el anfitrión de esta mesa de estudio.");
        }
        if (beacon.isMember(studentId)) {
            throw new IllegalArgumentException("Ya perteneces a esta mesa de estudio.");
        }

        if ("CANCELLED".equalsIgnoreCase(beacon.getStatus())) {
            throw new IllegalArgumentException("La mesa de estudio fue cancelada por su anfitrión.");
        }

        boolean joined = beacon.join(studentId);
        if (!joined) {
            if ("EXPIRED".equals(beacon.getStatus())) {
                throw new IllegalArgumentException("La mesa de estudio ya expiró.");
            }
            beaconRepository.update(beacon);
            throw new IllegalArgumentException("La mesa alcanzó su aforo máximo y no acepta más integrantes.");
        }
        beaconRepository.update(beacon);

        log.info("[Networking] Estudiante [{}] se unió a la mesa [{}] ({}/{}).",
                studentId, beacon.getId(), beacon.getCurrentCollaborators(), beacon.getMaxCollaborators());
        return beacon;
    }

    /**
     * El estudiante autenticado abandona la mesa de estudio, liberando un cupo.
     * Si el estudiante es el anfitrión, debe cancelar la mesa en lugar de abandonarla.
     */
    public StudyBeacon leaveBeacon(String beaconId, String studentId) {
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("Identidad del estudiante no disponible.");
        }
        StudyBeacon beacon = beaconRepository.findById(beaconId)
                .orElseThrow(() -> new IllegalArgumentException("Mesa de estudio no encontrada."));

        if (beacon.isHost(studentId)) {
            throw new IllegalArgumentException("El anfitrión no puede abandonar su propia mesa; debe cancelarla.");
        }
        if (!beacon.isMember(studentId)) {
            throw new IllegalArgumentException("No perteneces a esta mesa de estudio.");
        }

        boolean left = beacon.leave(studentId);
        if (!left) {
            throw new IllegalArgumentException("No fue posible abandonar la mesa de estudio.");
        }
        beaconRepository.update(beacon);
        log.info("[Networking] Estudiante [{}] abandonó la mesa [{}] ({}/{}).",
                studentId, beacon.getId(), beacon.getCurrentCollaborators(), beacon.getMaxCollaborators());
        return beacon;
    }

    /**
     * Cancela una mesa de estudio. Solo el anfitrión tiene permisos para cancelarla.
     */
    public void cancelBeacon(String beaconId, String studentId) {
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("Identidad no disponible para cancelar la mesa.");
        }
        StudyBeacon beacon = beaconRepository.findById(beaconId)
                .orElseThrow(() -> new IllegalArgumentException("Mesa de estudio no encontrada."));

        if (!beacon.isHost(studentId)) {
            throw new IllegalArgumentException("Solo el anfitrión puede cancelar esta mesa de estudio.");
        }

        beacon.cancel();
        beaconRepository.update(beacon);
        log.info("[Networking] Mesa [{}] cancelada por su anfitrión [{}].", beaconId, studentId);
    }

    // ─── Matching Dual (perfiles candidatos) ──────────────────────────────────

    /** Perfil de networking persistido del estudiante autenticado, si existe. */
    public java.util.Optional<StudentNetworkingProfile> getProfile(String studentCode) {
        if (isBlank(studentCode)) {
            return java.util.Optional.empty();
        }
        return networkingProfileRepository.findById(studentCode.trim().toUpperCase());
    }

    /** Perfiles elegibles (sin ghost mode y excluyendo al consultante autenticado). */
    public List<StudentNetworkingProfile> listEligibleProfiles(String studentId, String campus) {
        if (studentId == null || studentId.isBlank()) {
            return List.of();
        }
        return networkingProfileRepository.findEligibleCandidates(studentId, campus).stream()
                .filter(StudentNetworkingProfile::isEligibleForMatching)
                .peek(this::enrichContactChannelsFromStudentProfile)
                .toList();
    }

    /**
     * Upsert del perfil de networking del estudiante autenticado. La identidad es
     * inmutable: el código del token JWT sobrescribe cualquier código del cuerpo
     * (prevención IDOR). Los campos académicos (nombre, carrera, sede, ciclo) son
     * autoritativos desde el {@code StudentProfile} persistido: si existe registro,
     * esos valores mandan sobre los que envíe el cliente (nada de heredar stales).
     */
    public StudentNetworkingProfile syncProfile(String studentCode, StudentNetworkingProfile incoming) {
        if (studentCode == null || studentCode.isBlank()) {
            throw new IllegalArgumentException("Perfil de estudiante no identificable.");
        }
        if (incoming == null) {
            throw new IllegalArgumentException("El perfil de networking es obligatorio.");
        }

        String me = studentCode.trim().toUpperCase();
        StudentProfile persisted = studentRepository.findByStudentCode(me).orElse(null);
        StudentNetworkingProfile persistedNetworking = networkingProfileRepository.findById(me).orElse(null);
        incoming.setStudentCode(me);
        // Campos académicos autoritativos: mandan los del StudentProfile persistido
        // (sincronizado con la fuente institucional), NO los que calcule el cliente.
        // Sin esto, un valor stale del cliente (p. ej. ciclo 1 de un ciclo anterior o
        // una sede con formato viejo) pisaba el dato real en cada sync y el deck de
        // los compañeros mostraba ciclo/sede incorrectos. Si no hay persisted, se
        // conserva lo que envió el cliente (sin inventar valores).
        if (persisted != null) {
            if (!isBlank(persisted.getFullName())) {
                incoming.setFullName(persisted.getFullName());
            }
            if (!isBlank(persisted.getCareer())) {
                incoming.setCareer(persisted.getCareer());
            }
            if (!isBlank(persisted.getCampus())) {
                incoming.setCampus(persisted.getCampus());
            }
            if (persisted.getCurrentCycle() != null && persisted.getCurrentCycle() > 0) {
                incoming.setCycle(persisted.getCurrentCycle());
            }
        }
        if (isBlank(incoming.getAvatarLetter()) && !isBlank(incoming.getFullName())) {
            incoming.setAvatarLetter(initialLetter(incoming.getFullName()));
        }
        if (incoming.getFullName() == null || incoming.getFullName().isBlank()) {
            throw new IllegalArgumentException("El perfil de networking requiere el nombre del estudiante; sincroniza tu sesión institucional.");
        }

        boolean hasIncomingCourses = incoming.getEnrolledCoursesJson() != null;
        boolean hasIncomingCourseCodes = incoming.getEnrolledCourseCodesJson() != null;
        boolean hasIncomingWindows = incoming.getFreeWindowsJson() != null;
        if (!hasIncomingCourses && persistedNetworking != null) {
            incoming.setEnrolledCoursesJson(persistedNetworking.getEnrolledCoursesJson());
        }
        if (!hasIncomingCourseCodes && persistedNetworking != null) {
            incoming.setEnrolledCourseCodesJson(persistedNetworking.getEnrolledCourseCodesJson());
        }
        if (!hasIncomingWindows && persistedNetworking != null) {
            incoming.setFreeWindowsJson(persistedNetworking.getFreeWindowsJson());
        }
        if (hasIncomingWindows) {
            validateAndNormalizeFreeWindows(incoming);
        }

        enrichContactChannelsFromPersisted(incoming, persisted);
        incoming.setUpdatedAt(LocalDateTime.now());

        StudentNetworkingProfile saved = networkingProfileRepository.save(incoming);
        enrichContactChannelsFromPersisted(saved, persisted);
        log.debug("[Networking] Perfil de networking sincronizado para [{}] ghostMode={}", studentCode, saved.isGhostMode());
        return saved;
    }

    private void validateAndNormalizeFreeWindows(StudentNetworkingProfile profile) {
        List<FreeWindowDto> windows;
        try {
            windows = objectMapper.readValue(
                    profile.getFreeWindowsJson(), new TypeReference<List<FreeWindowDto>>() {});
        } catch (Exception e) {
            throw new IllegalArgumentException("Las ventanas libres deben ser una lista JSON válida.");
        }
        if (windows == null) {
            throw new IllegalArgumentException("Las ventanas libres no pueden ser nulas cuando se envían explícitamente.");
        }
        for (FreeWindowDto window : windows) {
            String start = normalizeHhMm(window.getStartTime());
            String end = normalizeHhMm(window.getEndTime());
            if (start == null || end == null || end.compareTo(start) <= 0) {
                throw new IllegalArgumentException(
                        "Cada ventana libre requiere startTime y endTime en formato HH:mm, con endTime mayor que startTime.");
            }
            window.setStartTime(start);
            window.setEndTime(end);
        }
        try {
            profile.setFreeWindowsJson(objectMapper.writeValueAsString(windows));
        } catch (Exception e) {
            throw new IllegalArgumentException("No fue posible normalizar las ventanas libres.");
        }
    }

    private String normalizeHhMm(String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        if (!value.matches("^\\d{1,2}:\\d{2}$")) return null;
        String[] parts = value.split(":");
        int hours = Integer.parseInt(parts[0]);
        int minutes = Integer.parseInt(parts[1]);
        if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
        return String.format("%02d:%02d", hours, minutes);
    }

    private void enrichContactChannelsFromStudentProfile(StudentNetworkingProfile candidate) {
        if (candidate == null || isBlank(candidate.getStudentCode())) return;
        StudentProfile persisted = studentRepository.findByStudentCode(candidate.getStudentCode())
                .or(() -> studentRepository.findByStudentCode(candidate.getStudentCode().toUpperCase()))
                .orElse(null);
        enrichContactChannelsFromPersisted(candidate, persisted);
    }

    private void enrichContactChannelsFromPersisted(StudentNetworkingProfile target, StudentProfile persisted) {
        if (target == null) return;
        Map<String, String> channels = new LinkedHashMap<>();
        if (!isBlank(target.getContactChannelsJson())) {
            try {
                Map<String, String> existing = objectMapper.readValue(
                        target.getContactChannelsJson(), new TypeReference<Map<String, String>>() {});
                if (existing != null) channels.putAll(existing);
            } catch (Exception ignored) {
            }
        }
        if (persisted != null && !isBlank(persisted.getBio())) {
            target.setBio(persisted.getBio().trim());
        }
        if (persisted != null && !isBlank(persisted.getAvatarUrl())) {
            target.setAvatarUrl(persisted.getAvatarUrl().trim());
        }
        if (persisted != null) {
            target.setAvatarColor(persisted.getAvatarColor());
        }
        if (persisted != null && !isBlank(persisted.getPhoneWhatsapp()) && isBlank(channels.get("whatsapp"))) {
            channels.put("whatsapp", persisted.getPhoneWhatsapp().trim());
        }
        if (persisted != null && !isBlank(persisted.getEmail()) && isBlank(channels.get("email"))) {
            channels.put("email", persisted.getEmail().trim());
        }
        try {
            target.setContactChannelsJson(objectMapper.writeValueAsString(channels));
        } catch (Exception ignored) {
        }
    }

    // ─── Utilidades ────────────────────────────────────────────────────────────

    private boolean isActive(StudyBeacon beacon) {
        if (beacon.getStatus() == null) return false;
        return "ACTIVE".equalsIgnoreCase(beacon.getStatus())
                || "FULL".equalsIgnoreCase(beacon.getStatus());
    }

    private String firstNonBlank(String primary, String fallback) {
        return !isBlank(primary) ? primary.trim() : (!isBlank(fallback) ? fallback.trim() : null);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String trimToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }

    private String initialLetter(String name) {
        return (name == null || name.isBlank()) ? "U" : name.trim().substring(0, 1).toUpperCase();
    }
}
