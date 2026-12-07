package com.utp.horario.infrastructure.mappers;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.NetworkingPost;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class NetworkingPostMapper {

    private final ObjectMapper objectMapper;

    public NetworkingPost toDomain(NetworkingPostEntity entity) {
        if (entity == null) return null;
        return NetworkingPost.builder()
                .id(entity.getId())
                .authorCode(entity.getAuthorCode())
                .category(entity.getCategory())
                .content(entity.getContent())
                .courseName(entity.getCourseName())
                .beaconId(entity.getBeaconId())
                .likedByCodes(parseLikes(entity.getLikedByCodes()))
                .createdAt(entity.getCreatedAt())
                .build();
    }

    public NetworkingPostEntity toEntity(NetworkingPost domain) {
        if (domain == null) return null;
        return NetworkingPostEntity.builder()
                .id(domain.getId())
                .authorCode(domain.getAuthorCode())
                .category(domain.getCategory())
                .content(domain.getContent())
                .courseName(domain.getCourseName())
                .beaconId(domain.getBeaconId())
                .likedByCodes(writeLikes(domain.getLikedByCodes()))
                .createdAt(domain.getCreatedAt())
                .build();
    }

    public NetworkingPostDto toDto(
            NetworkingPost post,
            StudentProfile author,
            StudyBeacon beacon,
            String viewerCode) {
        if (post == null) return null;
        Set<String> likes = post.getLikedByCodes() == null ? Set.of() : post.getLikedByCodes();
        String viewer = viewerCode == null ? null : viewerCode.trim().toUpperCase();
        return NetworkingPostDto.builder()
                .id(post.getId())
                .authorCode(post.getAuthorCode())
                .authorName(author != null ? author.getFullName() : null)
                .authorCareer(author != null ? author.getCareer() : null)
                .authorCycle(author != null ? author.getCurrentCycle() : null)
                .authorCampus(author != null ? author.getCampus() : null)
                .avatarUrl(author != null ? author.getAvatarUrl() : null)
                .avatarColor(author != null ? author.getAvatarColor() : null)
                .verified(true)
                .category(post.getCategory())
                .content(post.getContent())
                .courseName(post.getCourseName())
                .beaconId(post.getBeaconId())
                .beaconTitle(beacon != null ? beacon.getCourseName() : null)
                .beaconLocation(beacon != null ? beacon.getLocationName() : null)
                .beaconCategory(beacon != null ? beacon.getCategory() : null)
                .beaconStatus(beacon != null ? beacon.getStatus() : null)
                .likedByMe(viewer != null && likes.contains(viewer))
                .likeCount(likes.size())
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
