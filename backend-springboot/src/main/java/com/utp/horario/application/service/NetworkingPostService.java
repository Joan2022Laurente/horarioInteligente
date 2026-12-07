package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.NetworkingPost;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IStudyBeaconRepository;
import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import com.utp.horario.infrastructure.mappers.NetworkingPostMapper;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostRepository;
import com.utp.horario.interfaces.rest.dto.CreateNetworkingPostRequest;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Publicaciones sociales de Study Match: feed, creación, likes únicos y borrado por autor. */
@Service
@RequiredArgsConstructor
public class NetworkingPostService {

    public static final Set<String> CATEGORIES = Set.of("PROYECTO", "IDEA", "AVISO", "EQUIPO", "REUNION");
    private static final int MAX_CONTENT_LENGTH = 500;

    private final JPANetworkingPostRepository postRepository;
    private final NetworkingPostMapper postMapper;
    private final IStudentRepository studentRepository;
    private final IStudyBeaconRepository beaconRepository;

    public List<NetworkingPostDto> listPosts(
            String viewerCode,
            String category,
            String campus,
            String authorCode,
            String course) {
        String normalizedCategory = normalizeFilter(category);
        if (normalizedCategory != null && !CATEGORIES.contains(normalizedCategory)) {
            throw new IllegalArgumentException("Categoría de publicación no válida: " + category);
        }
        String normalizedAuthor = normalizeCode(authorCode);
        String normalizedCourse = trimToNull(course);
        String normalizedCampus = trimToNull(campus);

        return postRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(postMapper::toDomain)
                .filter(post -> normalizedCategory == null
                        || normalizedCategory.equalsIgnoreCase(post.getCategory()))
                .filter(post -> normalizedAuthor == null
                        || normalizedAuthor.equalsIgnoreCase(post.getAuthorCode()))
                .filter(post -> normalizedCourse == null
                        || (post.getCourseName() != null
                            && post.getCourseName().toLowerCase().contains(normalizedCourse.toLowerCase())))
                .filter(post -> {
                    if (normalizedCampus == null) return true;
                    StudentProfile author = findAuthor(post.getAuthorCode());
                    return author != null && author.getCampus() != null
                            && author.getCampus().equalsIgnoreCase(normalizedCampus);
                })
                .map(post -> toDto(post, viewerCode))
                .toList();
    }

    public NetworkingPostDto createPost(String authorCode, CreateNetworkingPostRequest request) {
        String me = normalizeCode(authorCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para publicar.");
        }
        if (request == null) {
            throw new IllegalArgumentException("El cuerpo de la publicación es obligatorio.");
        }
        String category = normalizeFilter(request.getCategory());
        if (category == null || !CATEGORIES.contains(category)) {
            throw new IllegalArgumentException("La categoría debe ser PROYECTO, IDEA, AVISO, EQUIPO o REUNION.");
        }
        String content = trimToNull(request.getContent());
        if (content == null) {
            throw new IllegalArgumentException("El contenido de la publicación es obligatorio.");
        }
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw new IllegalArgumentException("El contenido no puede exceder " + MAX_CONTENT_LENGTH + " caracteres.");
        }
        String courseName = trimToNull(request.getCourseName());
        if (courseName != null && courseName.length() > 128) {
            throw new IllegalArgumentException("El nombre del curso no puede exceder 128 caracteres.");
        }
        String beaconId = trimToNull(request.getBeaconId());
        if (beaconId != null) {
            StudyBeacon beacon = beaconRepository.findById(beaconId)
                    .orElseThrow(() -> new IllegalArgumentException("La reunión vinculada ya no existe."));
            if (!beacon.isHost(me)) {
                throw new AccessDeniedException("Solo puedes promocionar una reunión que tú organizas.");
            }
            if ("CANCELLED".equalsIgnoreCase(beacon.getStatus()) || "EXPIRED".equalsIgnoreCase(beacon.getStatus())) {
                throw new IllegalArgumentException("La reunión vinculada ya no está disponible.");
            }
        }

        NetworkingPostEntity saved = postRepository.save(NetworkingPostEntity.builder()
                .id(UUID.randomUUID().toString())
                .authorCode(me)
                .category(category)
                .content(content)
                .courseName(courseName)
                .beaconId(beaconId)
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build());

        return toDto(postMapper.toDomain(saved), me);
    }

    public NetworkingPostDto toggleLike(String postId, String studentCode) {
        String me = normalizeCode(studentCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para dar like.");
        }
        NetworkingPost post = findPost(postId);
        Set<String> likes = post.getLikedByCodes() == null
                ? new LinkedHashSet<>()
                : new LinkedHashSet<>(post.getLikedByCodes());
        if (!likes.remove(me)) {
            likes.add(me);
        }
        post.setLikedByCodes(likes);
        NetworkingPostEntity saved = postRepository.save(postMapper.toEntity(post));
        return toDto(postMapper.toDomain(saved), me);
    }

    public void deletePost(String postId, String studentCode) {
        String me = normalizeCode(studentCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para eliminar.");
        }
        NetworkingPost post = findPost(postId);
        if (!me.equalsIgnoreCase(post.getAuthorCode())) {
            throw new AccessDeniedException("Solo el autor puede eliminar esta publicación.");
        }
        postRepository.deleteById(post.getId());
    }

    private NetworkingPost findPost(String postId) {
        if (postId == null || postId.isBlank()) {
            throw new IllegalArgumentException("El identificador de la publicación es obligatorio.");
        }
        return postRepository.findById(postId.trim())
                .map(postMapper::toDomain)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada: " + postId));
    }

    private NetworkingPostDto toDto(NetworkingPost post, String viewerCode) {
        StudentProfile author = findAuthor(post.getAuthorCode());
        StudyBeacon beacon = post.getBeaconId() == null
                ? null
                : beaconRepository.findById(post.getBeaconId()).orElse(null);
        return postMapper.toDto(post, author, beacon, viewerCode);
    }

    private StudentProfile findAuthor(String code) {
        if (code == null || code.isBlank()) return null;
        String normalized = code.trim().toUpperCase();
        return studentRepository.findByStudentCode(normalized)
                .or(() -> studentRepository.findByStudentCode(code.trim()))
                .orElse(null);
    }

    private String normalizeFilter(String raw) {
        String value = trimToNull(raw);
        return value == null ? null : value.toUpperCase();
    }

    private String normalizeCode(String raw) {
        String value = trimToNull(raw);
        return value == null ? null : value.toUpperCase();
    }

    private String trimToNull(String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        return value.isEmpty() ? null : value;
    }
}
