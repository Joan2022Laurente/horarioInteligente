package com.utp.horario.infrastructure.mappers;

import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.infrastructure.entities.StudyBeaconEntity;
import com.utp.horario.interfaces.rest.dto.StudyBeaconDto;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Conversión bidireccional {@code StudyBeaconEntity} ⇄ {@code StudyBeacon} y
 * proyección hacia el DTO REST en la frontera de interfaces.
 */
@Component
public class StudyBeaconMapper {

    public StudyBeacon toDomain(StudyBeaconEntity entity) {
        if (entity == null) return null;
        return StudyBeacon.builder()
                .id(entity.getId())
                .hostId(entity.getHostId())
                .hostName(entity.getHostName())
                .hostAvatar(entity.getHostAvatar())
                .campus(entity.getCampus())
                .category(entity.getCategory() != null && !entity.getCategory().isBlank()
                        ? entity.getCategory().trim().toUpperCase()
                        : "ESTUDIO")
                .locationName(entity.getLocationName())
                .courseName(entity.getCourseName())
                .sectionCode(entity.getSectionCode())
                .objective(entity.getObjective())
                .evaluationCode(entity.getEvaluationCode())
                .evaluationName(entity.getEvaluationName())
                .evaluationDate(entity.getEvaluationDate())
                .maxCollaborators(requireCount(entity.getMaxCollaborators(), "maxCollaborators", entity.getId()))
                .currentCollaborators(requireCount(entity.getCurrentCollaborators(), "currentCollaborators", entity.getId()))
                .memberCodes(parseMemberCodes(entity.getMemberCodes()))
                .status(entity.getStatus())
                .expiresAt(entity.getExpiresAt())
                .createdAt(entity.getCreatedAt())
                .build();
    }

    public StudyBeaconEntity toEntity(StudyBeacon domain) {
        if (domain == null) return null;
        return StudyBeaconEntity.builder()
                .id(domain.getId())
                .hostId(domain.getHostId())
                .hostName(domain.getHostName())
                .hostAvatar(domain.getHostAvatar())
                .campus(domain.getCampus())
                .category(domain.getCategory())
                .locationName(domain.getLocationName())
                .courseName(domain.getCourseName())
                .sectionCode(domain.getSectionCode())
                .objective(domain.getObjective())
                .evaluationCode(domain.getEvaluationCode())
                .evaluationName(domain.getEvaluationName())
                .evaluationDate(domain.getEvaluationDate())
                .maxCollaborators(domain.getMaxCollaborators())
                .currentCollaborators(domain.getCurrentCollaborators())
                .memberCodes(serializeMemberCodes(domain.getMemberCodes()))
                .status(domain.getStatus())
                .expiresAt(domain.getExpiresAt())
                .createdAt(domain.getCreatedAt())
                .build();
    }

    public StudyBeaconDto toDto(StudyBeacon domain) {
        if (domain == null) return null;
        return StudyBeaconDto.builder()
                .id(domain.getId())
                .hostId(domain.getHostId())
                .hostName(domain.getHostName())
                .hostAvatar(domain.getHostAvatar())
                .campus(domain.getCampus())
                .category(domain.getCategory())
                .locationName(domain.getLocationName())
                .courseName(domain.getCourseName())
                .sectionCode(domain.getSectionCode())
                .objective(domain.getObjective())
                .evaluationCode(domain.getEvaluationCode())
                .evaluationName(domain.getEvaluationName())
                .evaluationDate(domain.getEvaluationDate())
                .maxCollaborators(domain.getMaxCollaborators())
                .currentCollaborators(domain.getCurrentCollaborators())
                .status(domain.getStatus())
                .expiresAt(domain.getExpiresAt())
                .createdAt(domain.getCreatedAt())
                .build();
    }

    public List<StudyBeaconDto> toDtoList(List<StudyBeacon> domains) {
        if (domains == null || domains.isEmpty()) return List.of();
        return domains.stream().map(this::toDto).toList();
    }

    private int requireCount(Integer value, String field, String beaconId) {
        if (value == null) {
            throw new IllegalStateException("Mesa " + beaconId + " sin valor persistido para " + field + ".");
        }
        return value;
    }

    private Set<String> parseMemberCodes(String raw) {
        Set<String> codes = new LinkedHashSet<>();
        if (raw == null || raw.isBlank()) return codes;
        for (String part : raw.split(",")) {
            String code = part.trim().toUpperCase();
            if (!code.isEmpty()) codes.add(code);
        }
        return codes;
    }

    private String serializeMemberCodes(Set<String> codes) {
        if (codes == null || codes.isEmpty()) return null;
        return codes.stream()
                .map(code -> code.trim().toUpperCase())
                .filter(code -> !code.isEmpty())
                .distinct()
                .reduce((a, b) -> a + "," + b)
                .orElse(null);
    }
}
