package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.infrastructure.entities.StudyMatchRequestEntity;
import com.utp.horario.infrastructure.mappers.NetworkingProfileMapper;
import com.utp.horario.infrastructure.repositories.JPAStudyMatchRequestRepository;
import com.utp.horario.interfaces.rest.dto.StudentNetworkingProfileDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchItemDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchOverviewDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Servicio de Match Mutuo multi-tenant.
 * Los canales de contacto (WhatsApp/Discord/Email) permanecen ocultos hasta que
 * ambas partes aceptan el match (status = ACCEPTED). Incluye la mascota oficial
 * de la app (UTOPIK_MASCOT), que acepta automáticamente para pruebas y demos.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StudyMatchService {

    public static final String MASCOT_CODE = "UTOPIK_MASCOT";
    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_ACCEPTED = "ACCEPTED";
    private static final String STATUS_REJECTED = "REJECTED";

    private final JPAStudyMatchRequestRepository matchRepository;
    private final INetworkingProfileRepository profileRepository;
    private final NetworkingProfileMapper profileMapper;

    public synchronized void ensureMascotProfile(String viewerStudentCode) {
        if (profileRepository.findById(MASCOT_CODE).isPresent()) {
            return;
        }
        String viewerCampus = Optional.ofNullable(viewerStudentCode)
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .flatMap(code -> profileRepository.findById(code.toUpperCase()))
                .map(StudentNetworkingProfile::getCampus)
                .filter(c -> c != null && !c.isBlank())
                .orElse("Lima Centro");

        StudentNetworkingProfile mascot = StudentNetworkingProfile.builder()
                .studentCode(MASCOT_CODE)
                .fullName("utopik · Mascota Oficial")
                .avatarLetter("U")
                .bio("Mascota oficial de utopik. Acepto tus solicitudes de match al instante para que pruebes conexiones y repasos con el Copiloto IA.")
                .career("Asistente de Estudio")
                .campus(viewerCampus)
                .cycle(null)
                .program("Mascota Oficial utopik")
                .enrolledCoursesJson("[]")
                .freeWindowsJson("[]")
                .skillsJson("[\"Organización\",\"Repaso IA\",\"Sílabos UTP\"]")
                .matchIntent("STUDY_BUDDY")
                .contactChannelsJson("{}")
                .ghostMode(false)
                .updatedAt(LocalDateTime.now())
                .build();

        profileRepository.save(mascot);
        log.info("[StudyMatch] Mascota oficial {} registrada en student_networking_profiles.", MASCOT_CODE);
    }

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
        ensureMascotProfile(me);

        List<StudyMatchRequestEntity> all = matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(me, me);
        Set<String> acceptedCodes = new HashSet<>();
        List<StudyMatchItemDto> received = new ArrayList<>();
        List<StudyMatchItemDto> sent = new ArrayList<>();

        for (StudyMatchRequestEntity row : all) {
            if (STATUS_ACCEPTED.equals(row.getStatus())) {
                String partner = me.equalsIgnoreCase(row.getRequesterCode()) ? row.getTargetCode() : row.getRequesterCode();
                if (partner != null) acceptedCodes.add(partner.toUpperCase());
            } else if (STATUS_PENDING.equals(row.getStatus())) {
                if (me.equalsIgnoreCase(row.getTargetCode())) {
                    received.add(toItemDto(row, row.getRequesterCode(), false));
                } else if (me.equalsIgnoreCase(row.getRequesterCode())) {
                    sent.add(toItemDto(row, row.getTargetCode(), false));
                }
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
        if (MASCOT_CODE.equals(target)) {
            ensureMascotProfile(me);
        } else if (profileRepository.findById(target).isEmpty()) {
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
                return toItemDto(savedReverse, target, true);
            }
            if (STATUS_ACCEPTED.equals(reverse.getStatus())) {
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

        boolean autoAccept = MASCOT_CODE.equals(target);
        entity.setStatus(autoAccept ? STATUS_ACCEPTED : STATUS_PENDING);
        entity.setRespondedAt(autoAccept ? LocalDateTime.now() : null);

        StudyMatchRequestEntity saved = matchRepository.save(entity);
        return toItemDto(saved, target, autoAccept);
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

        boolean accepted = "ACCEPT".equals(action);
        entity.setStatus(accepted ? STATUS_ACCEPTED : STATUS_REJECTED);
        entity.setRespondedAt(LocalDateTime.now());

        StudyMatchRequestEntity saved = matchRepository.save(entity);
        return toItemDto(saved, entity.getRequesterCode(), accepted);
    }

    private StudyMatchItemDto toItemDto(StudyMatchRequestEntity row, String peerCode, boolean includeContacts) {
        StudentNetworkingProfileDto peerDto = profileRepository.findById(peerCode)
                .map(profileMapper::toDto)
                .orElse(null);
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
