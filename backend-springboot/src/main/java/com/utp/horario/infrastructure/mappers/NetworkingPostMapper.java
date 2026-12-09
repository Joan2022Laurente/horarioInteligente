package com.utp.horario.infrastructure.mappers;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.service.UtopikAgentIdentity;
import com.utp.horario.domain.model.aggregate.NetworkingPost;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import com.utp.horario.interfaces.rest.dto.NetworkingPostMediaDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class NetworkingPostMapper {

    private final ObjectMapper objectMapper;
    private final UtopikAgentIdentity agentIdentity;

    public NetworkingPost toDomain(NetworkingPostEntity entity) {
        if (entity == null) return null;
        return NetworkingPost.builder()
                .id(entity.getId())
                .authorCode(entity.getAuthorCode())
                .actorType(entity.getActorType() != null && !entity.getActorType().isBlank()
                        ? entity.getActorType().trim().toUpperCase()
                        : "STUDENT")
                .category(entity.getCategory())
                .content(entity.getContent())
                .courseName(entity.getCourseName())
                .beaconId(entity.getBeaconId())
                .parentPostId(entity.getParentPostId())
                .likedByCodes(parseLikes(entity.getLikedByCodes()))
                .createdAt(entity.getCreatedAt())
                .build();
    }

    public NetworkingPostEntity toEntity(NetworkingPost domain) {
        if (domain == null) return null;
        return NetworkingPostEntity.builder()
                .id(domain.getId())
                .authorCode(domain.getAuthorCode())
                .actorType(domain.getActorType())
                .category(domain.getCategory())
                .content(domain.getContent())
                .courseName(domain.getCourseName())
                .beaconId(domain.getBeaconId())
                .parentPostId(domain.getParentPostId())
                .likedByCodes(writeLikes(domain.getLikedByCodes()))
                .createdAt(domain.getCreatedAt())
                .build();
    }

    public NetworkingPostDto toDto(
            NetworkingPost post,
            StudentProfile author,
            StudyBeacon beacon,
            String viewerCode,
            boolean adminViewer,
            List<NetworkingPostMediaDto> media) {
        if (post == null) return null;
        Set<String> likes = post.getLikedByCodes() == null ? Set.of() : post.getLikedByCodes();
        String viewer = viewerCode == null ? null : viewerCode.trim().toUpperCase();
        String actorType = post.getActorType() == null ? "STUDENT" : post.getActorType().toUpperCase();
        boolean isAgent = "AGENT".equals(actorType);
        return NetworkingPostDto.builder()
                .id(post.getId())
                .authorCode(post.getAuthorCode())
                .actorType(actorType)
                .officialAgent(isAgent)
                .authorName(isAgent
                        ? agentIdentity.displayName()
                        : (author != null ? author.getFullName() : null))
                .authorCareer(isAgent ? null : (author != null ? author.getCareer() : null))
                .authorCycle(isAgent ? null : (author != null ? author.getCurrentCycle() : null))
                .authorCampus(isAgent ? null : (author != null ? author.getCampus() : null))
                .avatarUrl(isAgent ? null : (author != null ? author.getAvatarUrl() : null))
                .avatarColor(isAgent
                        ? agentIdentity.avatarColor()
                        : (author != null ? author.getAvatarColor() : null))
                .verified(!isAgent)
                .category(post.getCategory())
                .content(post.getContent())
                .media(media != null ? media : List.of())
                .courseName(post.getCourseName())
                .beaconId(post.getBeaconId())
                .beaconTitle(beacon != null ? beacon.getCourseName() : null)
                .beaconLocation(beacon != null ? beacon.getLocationName() : null)
                .beaconCategory(beacon != null ? beacon.getCategory() : null)
                .beaconStatus(beacon != null ? beacon.getStatus() : null)
                .parentPostId(post.getParentPostId())
                .likedByMe(viewer != null && likes.contains(viewer))
                .likedByAgent(likes.contains(agentIdentity.code()))
                .likeCount(likes.size())
                .canDelete(isAgent
                        ? adminViewer
                        : viewer != null && post.getAuthorCode() != null
                            && viewer.equalsIgnoreCase(post.getAuthorCode()))
                .createdAt(post.getCreatedAt())
                .build();
    }

    private Set<String> parseLikes(String raw) {
        Set<String> codes = new LinkedHashSet<>();
        if (raw == null || raw.isBlank()) return codes;
        try {
            List<String> parsed = objectMapper.readValue(raw, new TypeReference<List<String>>() {});
            if (parsed != null) {
                for (String code : parsed) {
                    if (code != null && !code.isBlank()) codes.add(code.trim().toUpperCase());
                }
            }
        } catch (Exception e) {
            throw new IllegalStateException("Los likes persistidos de la publicación no son JSON válido.", e);
        }
        return codes;
    }

    private String writeLikes(Set<String> codes) {
        if (codes == null || codes.isEmpty()) return "[]";
        try {
            List<String> normalized = codes.stream()
                    .filter(code -> code != null && !code.isBlank())
                    .map(code -> code.trim().toUpperCase())
                    .distinct()
                    .toList();
            return objectMapper.writeValueAsString(normalized);
        } catch (Exception e) {
            throw new IllegalStateException("No fue posible serializar los likes de la publicación.", e);
        }
    }
}
