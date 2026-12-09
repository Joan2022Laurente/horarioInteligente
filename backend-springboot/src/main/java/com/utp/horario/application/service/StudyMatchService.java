package com.utp.horario.application.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.infrastructure.entities.StudyMatchRequestEntity;
import com.utp.horario.infrastructure.mappers.NetworkingProfileMapper;
import com.utp.horario.infrastructure.repositories.JPAMarketplaceRepository;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostRepository;
import com.utp.horario.infrastructure.repositories.JPAStudyBeaconRepository;
import com.utp.horario.infrastructure.repositories.JPAStudyMatchRequestRepository;
import com.utp.horario.interfaces.rest.dto.FreeWindowDto;
import com.utp.horario.interfaces.rest.dto.PublicStudentProfileDto;
import com.utp.horario.interfaces.rest.dto.StudentNetworkingProfileDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchItemDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchOverviewDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Servicio de Match Mutuo multi-tenant.
 * Los canales de contacto (WhatsApp/Discord/Email) permanecen ocultos hasta que
 * ambas partes aceptan el match (status = ACCEPTED).
 */
@Service
@RequiredArgsConstructor
public class StudyMatchService {

    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_ACCEPTED = "ACCEPTED";
    private static final String STATUS_REJECTED = "REJECTED";

    private final JPAStudyMatchRequestRepository matchRepository;
    private final INetworkingProfileRepository profileRepository;
    private final IStudentRepository studentRepository;
    private final NetworkingProfileMapper profileMapper;
    private final JPANetworkingPostRepository postRepository;
    private final JPAStudyBeaconRepository beaconRepository;
    private final JPAMarketplaceRepository marketplaceRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public Set<String> findAcceptedPartnerCodes(String studentCode) {
        String me = normalizeCode(studentCode);
        if (me == null) return Set.of();

        Set<String> accepted = new HashSet<>();
        for (StudyMatchRequestEntity req : matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(me, me)) {
            if (!STATUS_ACCEPTED.equals(req.getStatus())) continue;
            String partner = me.equalsIgnoreCase(req.getRequesterCode()) ? req.getTargetCode() : req.getRequesterCode();
            if (partner != null) accepted.add(partner.toUpperCase());
        }
        return accepted;
    }

    public StudentNetworkingProfileDto sanitizeContactForViewer(
            StudentNetworkingProfileDto dto,
            String viewerCode,
            Set<String> acceptedPartners) {
        if (dto == null || dto.getStudentCode() == null) return dto;
        String code = dto.getStudentCode().toUpperCase();
        if (code.equalsIgnoreCase(viewerCode) || acceptedPartners.contains(code)) {
            return dto;
        }
        dto.setContactChannels(null);
        return dto;
    }

    public StudyMatchOverviewDto getOverview(String studentCode) {
        String me = requireCode(studentCode);

        List<StudyMatchRequestEntity> all = matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(me, me);
        Set<String> acceptedCodes = new HashSet<>();
        List<StudyMatchItemDto> received = new ArrayList<>();
        List<StudyMatchItemDto> sent = new ArrayList<>();

        for (StudyMatchRequestEntity row : all) {
            if (!STATUS_ACCEPTED.equals(row.getStatus())) continue;
            String partner = me.equalsIgnoreCase(row.getRequesterCode()) ? row.getTargetCode() : row.getRequesterCode();
            if (partner != null) acceptedCodes.add(partner.toUpperCase());
        }
        for (StudyMatchRequestEntity row : all) {
            if (!STATUS_PENDING.equals(row.getStatus())) continue;
            String partner = me.equalsIgnoreCase(row.getRequesterCode()) ? row.getTargetCode() : row.getRequesterCode();
            if (partner != null && acceptedCodes.contains(partner.toUpperCase())) continue;
            if (me.equalsIgnoreCase(row.getTargetCode())) {
                received.add(toItemDto(row, row.getRequesterCode(), false));
            } else if (me.equalsIgnoreCase(row.getRequesterCode())) {
                sent.add(toItemDto(row, row.getTargetCode(), false));
            }
        }

        return StudyMatchOverviewDto.builder()
                .received(received)
                .sent(sent)
                .acceptedCodes(new ArrayList<>(acceptedCodes))
                .build();
    }

    public StudyMatchItemDto requestMatch(String requesterCode, String targetCodeRaw) {
        String me = requireCode(requesterCode);
        String target = normalizeCode(targetCodeRaw);
        if (target == null) {
            throw new IllegalArgumentException("El código del compañero es obligatorio.");
        }
        if (me.equalsIgnoreCase(target)) {
            throw new IllegalArgumentException("No puedes enviarte una solicitud de match a ti mismo.");
        }
        if (profileRepository.findById(target).isEmpty()) {
            throw new IllegalArgumentException("El perfil seleccionado ya no está disponible.");
        }

        // Si el otro alumno ya me había enviado solicitud pendiente, se concreta el match mutuo.
        Optional<StudyMatchRequestEntity> reverseOpt = matchRepository.findByRequesterCodeAndTargetCode(target, me);
        if (reverseOpt.isPresent()) {
            StudyMatchRequestEntity reverse = reverseOpt.get();
            if (STATUS_PENDING.equals(reverse.getStatus())) {
                reverse.setStatus(STATUS_ACCEPTED);
                reverse.setRespondedAt(LocalDateTime.now());
                StudyMatchRequestEntity savedReverse = matchRepository.save(reverse);
                resolveMirrorRequest(me, target, STATUS_ACCEPTED);
                return toItemDto(savedReverse, target, true);
            }
            if (STATUS_ACCEPTED.equals(reverse.getStatus())) {
                resolveMirrorRequest(me, target, STATUS_ACCEPTED);
                return toItemDto(reverse, target, true);
            }
        }

        StudyMatchRequestEntity entity = matchRepository.findByRequesterCodeAndTargetCode(me, target)
                .orElseGet(() -> StudyMatchRequestEntity.builder()
                        .id("mreq_" + UUID.randomUUID().toString().substring(0, 12))
                        .requesterCode(me)
                        .targetCode(target)
                        .createdAt(LocalDateTime.now())
                        .build());

        if (STATUS_ACCEPTED.equals(entity.getStatus())) {
            return toItemDto(entity, target, true);
        }

        entity.setStatus(STATUS_PENDING);
        entity.setRespondedAt(null);

        StudyMatchRequestEntity saved = matchRepository.save(entity);
        return toItemDto(saved, target, false);
    }

    public StudyMatchItemDto respondToMatch(String studentCode, String requestId, String actionRaw) {
        String me = requireCode(studentCode);
        if (requestId == null || requestId.isBlank()) {
            throw new IllegalArgumentException("El identificador de la solicitud es obligatorio.");
        }
        String action = actionRaw == null ? "" : actionRaw.trim().toUpperCase();
        if (!"ACCEPT".equals(action) && !"REJECT".equals(action)) {
            throw new IllegalArgumentException("Acción inválida. Usa ACCEPT o REJECT.");
        }

        StudyMatchRequestEntity entity = matchRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Solicitud de match no encontrada."));

        if (!me.equalsIgnoreCase(entity.getTargetCode())) {
            throw new IllegalStateException("Solo el destinatario puede responder esta solicitud de match.");
        }
        if (!STATUS_PENDING.equals(entity.getStatus())) {
            throw new IllegalArgumentException("La solicitud de match ya fue respondida.");
        }

        boolean accepted = "ACCEPT".equals(action);
        entity.setStatus(accepted ? STATUS_ACCEPTED : STATUS_REJECTED);
        entity.setRespondedAt(LocalDateTime.now());

        StudyMatchRequestEntity saved = matchRepository.save(entity);
        resolveMirrorRequest(me, entity.getRequesterCode(), accepted ? STATUS_ACCEPTED : STATUS_REJECTED);
        return toItemDto(saved, entity.getRequesterCode(), accepted);
    }

    /** Mantiene ambas direcciones de una solicitud en el mismo estado para no dejar pendientes fantasma. */
    private void resolveMirrorRequest(String requesterCode, String targetCode, String status) {
        matchRepository.findByRequesterCodeAndTargetCode(requesterCode, targetCode).ifPresent(mirror -> {
            if (STATUS_PENDING.equals(mirror.getStatus())) {
                mirror.setStatus(status);
                mirror.setRespondedAt(LocalDateTime.now());
                matchRepository.save(mirror);
            }
        });
    }

    private StudyMatchItemDto toItemDto(StudyMatchRequestEntity row, String peerCode, boolean includeContacts) {
        String normalizedPeer = peerCode == null ? null : peerCode.trim().toUpperCase();
        StudentNetworkingProfileDto peerDto = normalizedPeer == null
                ? null
                : profileRepository.findById(normalizedPeer).map(profileMapper::toDto).orElse(null);
        if (peerDto != null) {
            studentRepository.findByStudentCode(normalizedPeer)
                    .ifPresent(student -> {
                        peerDto.setAvatarUrl(student.getAvatarUrl());
                        peerDto.setAvatarColor(student.getAvatarColor());
                        if (peerDto.getBio() == null || peerDto.getBio().isBlank()) {
                            peerDto.setBio(student.getBio());
                        }
                        if (includeContacts) {
                            java.util.Map<String, String> channels = peerDto.getContactChannels() == null
                                    ? new java.util.LinkedHashMap<>()
                                    : new java.util.LinkedHashMap<>(peerDto.getContactChannels());
                            if ((channels.get("whatsapp") == null || channels.get("whatsapp").isBlank())
                                    && student.getPhoneWhatsapp() != null && !student.getPhoneWhatsapp().isBlank()) {
                                channels.put("whatsapp", student.getPhoneWhatsapp().trim());
                            }
                            if ((channels.get("email") == null || channels.get("email").isBlank())
                                    && student.getEmail() != null && !student.getEmail().isBlank()) {
                                channels.put("email", student.getEmail().trim());
                            }
                            peerDto.setContactChannels(channels);
                        }
                    });
        }
        if (peerDto != null && !includeContacts) {
            peerDto.setContactChannels(null);
        }
        return StudyMatchItemDto.builder()
                .id(row.getId())
                .requesterCode(row.getRequesterCode())
                .targetCode(row.getTargetCode())
                .status(row.getStatus())
                .createdAt(row.getCreatedAt())
                .respondedAt(row.getRespondedAt())
                .peer(peerDto)
                .build();
    }

    /**
     * Perfil público de un estudiante recortado en el servidor según la relación con el
     * espectador. Nunca incluye canales de contacto salvo SELF/CONNECTION, ni la lista
     * completa de cursos/ventanas del otro (solo la intersección compartida). Un usuario
     * en modo invisible expone solo su identidad mínima salvo conexión.
     */
    public PublicStudentProfileDto getPublicProfile(String viewerCodeRaw, String targetCodeRaw) {
        String viewer = requireCode(viewerCodeRaw);
        String target = normalizeCode(targetCodeRaw);
        if (target == null) {
            throw new IllegalArgumentException("Código de estudiante requerido.");
        }
        StudentProfile student = studentRepository.findByStudentCode(target).orElse(null);
        StudentNetworkingProfile networking = profileRepository.findById(target).orElse(null);
        if (student == null && networking == null) {
            throw new ResourceNotFoundException("Perfil no encontrado: " + target);
        }

        String relation = computeRelation(viewer, target);
        boolean self = "SELF".equals(relation);
        boolean connection = "CONNECTION".equals(relation);
        boolean ghostLimited = networking != null && networking.isGhostMode() && !self && !connection;

        String fullName = firstNonBlank(
                networking != null ? networking.getFullName() : null,
                student != null ? student.getFullName() : null, target);
        PublicStudentProfileDto.PublicStudentProfileDtoBuilder builder = PublicStudentProfileDto.builder()
                .studentCode(target)
                .fullName(fullName)
                .avatarLetter(firstNonBlank(
                        networking != null ? networking.getAvatarLetter() : null,
                        fullName.substring(0, 1).toUpperCase()))
                .avatarUrl(firstNonBlank(
                        student != null ? student.getAvatarUrl() : null,
                        networking != null ? networking.getAvatarUrl() : null))
                .avatarColor(firstNonBlank(
                        student != null ? student.getAvatarColor() : null,
                        networking != null ? networking.getAvatarColor() : null))
                .career(firstNonBlank(
                        networking != null ? networking.getCareer() : null,
                        student != null ? student.getCareer() : null))
                .campus(firstNonBlank(
                        networking != null ? networking.getCampus() : null,
                        student != null ? student.getCampus() : null))
                .cycle(networking != null && networking.getCycle() != null && networking.getCycle() > 0
                        ? networking.getCycle()
                        : (student != null ? student.getCurrentCycle() : null))
                .relation(relation);

        if (ghostLimited) {
            return builder.sharedCourses(List.of()).build();
        }

        builder.bio(firstNonBlank(
                        networking != null ? networking.getBio() : null,
                        student != null ? student.getBio() : null))
                .skills(networking != null ? parseStringList(networking.getSkillsJson()) : List.of())
                .matchIntent(networking != null ? networking.getMatchIntent() : null)
                .sharedCourses(sharedCourseNames(viewer, target, networking, self))
                .sharedWindowLabel(self ? null : sharedWindowLabel(viewer, target, networking))
                .contactChannels((self || connection) ? buildContactChannels(networking, student) : null)
                .stats(PublicStudentProfileDto.Stats.builder()
                        .postsCount(postRepository.countByAuthorCode(target))
                        .beaconsHostedCount(beaconRepository.countByHostId(target))
                        .listingsCount(marketplaceRepository.countBySellerCodeIgnoreCase(target))
                        .build());
        return builder.build();
    }

    private String computeRelation(String viewer, String target) {
        if (viewer.equalsIgnoreCase(target)) {
            return "SELF";
        }
        String relation = "NONE";
        for (StudyMatchRequestEntity row : matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(viewer, viewer)) {
            String requester = row.getRequesterCode() != null ? row.getRequesterCode().toUpperCase() : "";
            String targetPeer = row.getTargetCode() != null ? row.getTargetCode().toUpperCase() : "";
            boolean involvesTarget = target.equals(requester) || target.equals(targetPeer);
            if (!involvesTarget) continue;
            if (STATUS_ACCEPTED.equalsIgnoreCase(row.getStatus())) {
                return "CONNECTION";
            }
            if (STATUS_PENDING.equalsIgnoreCase(row.getStatus())) {
                relation = target.equals(requester) ? "PENDING_IN" : "PENDING_OUT";
            }
        }
        return relation;
    }

    private List<String> sharedCourseNames(String viewer, String target, StudentNetworkingProfile targetProfile, boolean self) {
        List<String> targetNames = targetProfile != null ? parseStringList(targetProfile.getEnrolledCoursesJson()) : List.of();
        if (self) {
            return targetNames;
        }
        StudentNetworkingProfile viewerProfile = profileRepository.findById(viewer).orElse(null);
        if (viewerProfile == null) {
            return List.of();
        }
        Set<String> viewerKeys = new HashSet<>();
        for (String name : parseStringList(viewerProfile.getEnrolledCoursesJson())) {
            viewerKeys.add(normalizeCourseKey(name));
        }
        for (String code : parseStringList(viewerProfile.getEnrolledCourseCodesJson())) {
            viewerKeys.add(normalizeCourseKey(code));
        }
        // Solo nombres compartidos reales (nunca devolver códigos crudos como si fueran cursos).
        List<String> shared = new ArrayList<>();
        for (String name : targetNames) {
            if (viewerKeys.contains(normalizeCourseKey(name))) {
                shared.add(name);
            }
        }
        return shared;
    }

    private String sharedWindowLabel(String viewer, String target, StudentNetworkingProfile targetProfile) {
        StudentNetworkingProfile viewerProfile = profileRepository.findById(viewer).orElse(null);
        if (viewerProfile == null || targetProfile == null) {
            return null;
        }
        List<FreeWindowDto> mine = parseWindows(viewerProfile.getFreeWindowsJson());
        List<FreeWindowDto> theirs = parseWindows(targetProfile.getFreeWindowsJson());
        String bestLabel = null;
        int bestMinutes = 0;
        for (FreeWindowDto mineWindow : mine) {
            for (FreeWindowDto theirWindow : theirs) {
                if (mineWindow.getDayNumber() == null || theirWindow.getDayNumber() == null
                        || !mineWindow.getDayNumber().equals(theirWindow.getDayNumber())) {
                    continue;
                }
                int start = Math.max(toMinutes(mineWindow.getStartTime()), toMinutes(theirWindow.getStartTime()));
                int end = Math.min(toMinutes(mineWindow.getEndTime()), toMinutes(theirWindow.getEndTime()));
                if (end - start > bestMinutes) {
                    bestMinutes = end - start;
                    String day = firstNonBlank(theirWindow.getDayName(), mineWindow.getDayName());
                    bestLabel = day + " " + formatMinutes(start) + " – " + formatMinutes(end);
                }
            }
        }
        return bestLabel;
    }

    private Map<String, String> buildContactChannels(StudentNetworkingProfile networking, StudentProfile student) {
        Map<String, String> channels = new LinkedHashMap<>();
        if (networking != null && networking.getContactChannelsJson() != null && !networking.getContactChannelsJson().isBlank()) {
            try {
                Map<String, String> parsed = objectMapper.readValue(
                        networking.getContactChannelsJson(), new TypeReference<Map<String, String>>() {});
                if (parsed != null) channels.putAll(parsed);
            } catch (Exception ignored) {
                // Canales ilegibles se tratan como ausentes; nunca se inventan.
            }
        }
        if (student != null) {
            if ((channels.get("whatsapp") == null || channels.get("whatsapp").isBlank())
                    && student.getPhoneWhatsapp() != null && !student.getPhoneWhatsapp().isBlank()) {
                channels.put("whatsapp", student.getPhoneWhatsapp().trim());
            }
            if ((channels.get("email") == null || channels.get("email").isBlank())
                    && student.getEmail() != null && !student.getEmail().isBlank()) {
                channels.put("email", student.getEmail().trim());
            }
        }
        channels.values().removeIf(v -> v == null || v.isBlank());
        return channels;
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            List<String> parsed = objectMapper.readValue(json, new TypeReference<List<String>>() {});
            return parsed != null ? parsed : List.of();
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<FreeWindowDto> parseWindows(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            List<FreeWindowDto> parsed = objectMapper.readValue(json, new TypeReference<List<FreeWindowDto>>() {});
            return parsed != null ? parsed : List.of();
        } catch (Exception e) {
            return List.of();
        }
    }

    private int toMinutes(String hhMm) {
        if (hhMm == null || !hhMm.matches("^\\d{1,2}:\\d{2}$")) return Integer.MIN_VALUE / 2;
        String[] parts = hhMm.trim().split(":");
        return Integer.parseInt(parts[0]) * 60 + Integer.parseInt(parts[1]);
    }

    private String formatMinutes(int minutes) {
        return String.format("%02d:%02d", minutes / 60, minutes % 60);
    }

    private String normalizeCourseKey(String value) {
        if (value == null) return "";
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase();
        return normalized.replaceAll("[^a-z0-9]", "");
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) return value.trim();
        }
        return null;
    }

    private String requireCode(String code) {
        String clean = normalizeCode(code);
        if (clean == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida.");
        }
        return clean;
    }

    private String normalizeCode(String code) {
        if (code == null || code.isBlank()) return null;
        return code.trim().toUpperCase();
    }
}
