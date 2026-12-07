package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.infrastructure.entities.StudyMatchRequestEntity;
import com.utp.horario.infrastructure.mappers.NetworkingProfileMapper;
import com.utp.horario.infrastructure.repositories.JPAStudyMatchRequestRepository;
import com.utp.horario.interfaces.rest.dto.StudentNetworkingProfileDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchItemDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchOverviewDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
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
