package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.NetworkingPost;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IStudyBeaconRepository;
import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import com.utp.horario.infrastructure.entities.NetworkingPostMediaEntity;
import com.utp.horario.infrastructure.mappers.NetworkingPostMapper;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostMediaRepository;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostRepository;
import com.utp.horario.interfaces.rest.dto.CreateNetworkingPostRequest;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import com.utp.horario.interfaces.rest.dto.NetworkingPostMediaDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Publicaciones sociales de Study Match: feed, creación, likes únicos y borrado por autor.
 * La media (imágenes en V1) vive en {@code networking_post_media}: al listar se trae
 * en UNA consulta batch por postIds; al crear se adjunta en la misma transacción
 * del post; al borrar se eliminan filas y objetos de storage (con reporte honesto
 * si la limpieza de storage falla, nunca simulándola).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NetworkingPostService {

    public static final Set<String> CATEGORIES = Set.of("PROYECTO", "IDEA", "AVISO", "EQUIPO", "REUNION");
    private static final int MAX_CONTENT_LENGTH = 500;

    private final JPANetworkingPostRepository postRepository;
    private final NetworkingPostMapper postMapper;
    private final IStudentRepository studentRepository;
    private final IStudyBeaconRepository beaconRepository;
    private final UtopikAgentIdentity agentIdentity;
    private final JPANetworkingPostMediaRepository mediaRepository;
    private final NetworkingMediaService networkingMediaService;

    public List<NetworkingPostDto> listPosts(
            String viewerCode,
            String category,
            String campus,
            String authorCode,
            String course,
            boolean adminViewer) {
        String normalizedCategory = normalizeFilter(category);
        if (normalizedCategory != null && !CATEGORIES.contains(normalizedCategory)) {
            throw new IllegalArgumentException("Categoría de publicación no válida: " + category);
        }
        String normalizedAuthor = normalizeCode(authorCode);
        String normalizedCourse = trimToNull(course);
        String normalizedCampus = trimToNull(campus);

        List<NetworkingPost> filtered = postRepository.findAllByOrderByCreatedAtDesc().stream()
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
                    if ("AGENT".equalsIgnoreCase(post.getActorType())) return true;
                    StudentProfile author = findAuthor(post.getAuthorCode());
                    return author != null && author.getCampus() != null
                            && author.getCampus().equalsIgnoreCase(normalizedCampus);
                })
                .toList();

        Map<String, List<NetworkingPostMediaDto>> mediaByPost = mediaDtosByPost(
                filtered.stream().map(NetworkingPost::getId).filter(Objects::nonNull).toList());
        return filtered.stream()
                .map(post -> toDto(post, viewerCode, adminViewer,
                        mediaByPost.getOrDefault(post.getId(), List.of())))
                .toList();
    }

    @Transactional
    public NetworkingPostDto createPost(String authorCode, CreateNetworkingPostRequest request, boolean asAgent) {
        String me = normalizeCode(authorCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para publicar.");
        }
        if (request == null) {
            throw new IllegalArgumentException("El cuerpo de la publicación es obligatorio.");
        }

        List<String> mediaIds = request.getMediaIds() != null ? request.getMediaIds() : List.of();
        String parentPostIdEarly = trimToNull(request.getParentPostId());
        if (parentPostIdEarly != null && !mediaIds.isEmpty()) {
            throw new IllegalArgumentException("Las respuestas no admiten imágenes adjuntas.");
        }
        // Se valida la propiedad/estado ANTES de crear el post: si algo falla, no se crea nada.
        List<NetworkingPostMediaEntity> attachable = networkingMediaService.validateAttachable(me, mediaIds);
        if (attachable == null) attachable = List.of();

        String content = trimToNull(request.getContent());
        if (content == null && attachable.isEmpty()) {
            throw new IllegalArgumentException("El contenido de la publicación es obligatorio.");
        }
        if (content != null && content.length() > MAX_CONTENT_LENGTH) {
            throw new IllegalArgumentException("El contenido no puede exceder " + MAX_CONTENT_LENGTH + " caracteres.");
        }

        String actorCode = asAgent ? agentIdentity.code() : me;
        String actorType = asAgent ? "AGENT" : "STUDENT";
        String parentPostId = parentPostIdEarly;
        String category;
        String courseName;
        String beaconId;

        if (parentPostId != null) {
            NetworkingPost parent = findPost(parentPostId);
            if (parent.getParentPostId() != null) {
                throw new IllegalArgumentException("Solo se puede responder a una publicación principal.");
            }
            category = parent.getCategory();
            courseName = parent.getCourseName();
            beaconId = null;
        } else {
            category = normalizeFilter(request.getCategory());
            if (category == null || !CATEGORIES.contains(category)) {
                throw new IllegalArgumentException("La categoría debe ser PROYECTO, IDEA, AVISO, EQUIPO o REUNION.");
            }
            courseName = trimToNull(request.getCourseName());
            if (courseName != null && courseName.length() > 128) {
                throw new IllegalArgumentException("El nombre del curso no puede exceder 128 caracteres.");
            }
            beaconId = trimToNull(request.getBeaconId());
            if (beaconId != null) {
                if (asAgent) {
                    throw new IllegalArgumentException("Utopik Agent no organiza reuniones; no puede promocionar una mesa.");
                }
                StudyBeacon beacon = beaconRepository.findById(beaconId)
                        .orElseThrow(() -> new IllegalArgumentException("La reunión vinculada ya no existe."));
                if (!beacon.isHost(me)) {
                    throw new AccessDeniedException("Solo puedes promocionar una reunión que tú organizas.");
                }
                if ("CANCELLED".equalsIgnoreCase(beacon.getStatus()) || "EXPIRED".equalsIgnoreCase(beacon.getStatus())) {
                    throw new IllegalArgumentException("La reunión vinculada ya no está disponible.");
                }
            }
        }

        NetworkingPostEntity saved = postRepository.save(NetworkingPostEntity.builder()
                .id(UUID.randomUUID().toString())
                .authorCode(actorCode)
                .actorType(actorType)
                .category(category)
                .content(content != null ? content : "")
                .courseName(courseName)
                .beaconId(beaconId)
                .parentPostId(parentPostId)
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build());

        List<NetworkingPostMediaEntity> attached = networkingMediaService.attach(attachable, saved.getId());
        if (attached == null) attached = List.of();
        List<NetworkingPostMediaDto> mediaDtos = attached.stream()
                .map(networkingMediaService::toDto)
                .filter(Objects::nonNull)
                .toList();
        return toDto(postMapper.toDomain(saved), me, asAgent, mediaDtos);
    }

    public NetworkingPostDto toggleLike(String postId, String studentCode, boolean asAgent) {
        String me = normalizeCode(studentCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para dar like.");
        }
        String actorCode = asAgent ? agentIdentity.code() : me;
        NetworkingPost post = findPost(postId);
        Set<String> likes = post.getLikedByCodes() == null
                ? new LinkedHashSet<>()
                : new LinkedHashSet<>(post.getLikedByCodes());
        if (!likes.remove(actorCode)) {
            likes.add(actorCode);
        }
        post.setLikedByCodes(likes);
        NetworkingPostEntity saved = postRepository.save(postMapper.toEntity(post));
        List<NetworkingPostMediaDto> mediaDtos = mediaDtosByPost(List.of(saved.getId()))
                .getOrDefault(saved.getId(), List.of());
        return toDto(postMapper.toDomain(saved), actorCode, asAgent, mediaDtos);
    }

    /**
     * Borra el post, sus filas de media y (best-effort con reporte) sus objetos de storage.
     * Devuelve true si todo el storage quedó limpio; false si algún objeto no se pudo
     * borrar (queda para el barrido de huérfanos, nunca se simula limpieza total).
     */
    @Transactional
    public boolean deletePost(String postId, String studentCode, boolean adminViewer) {
        String me = normalizeCode(studentCode);
        if (me == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para eliminar.");
        }
        NetworkingPost post = findPost(postId);
        boolean isAgentPost = "AGENT".equalsIgnoreCase(post.getActorType());
        boolean canDelete = isAgentPost
                ? adminViewer
                : me.equalsIgnoreCase(post.getAuthorCode());
        if (!canDelete) {
            throw new AccessDeniedException("Solo el autor o un administrador del agente puede eliminar esta publicación.");
        }
        List<NetworkingPostMediaEntity> mediaEntities = findMediaOfPost(post.getId());
        postRepository.deleteById(post.getId());
        if (!mediaEntities.isEmpty()) {
            mediaRepository.deleteAll(mediaEntities);
        }
        boolean cleaned = networkingMediaService.deleteObjectFiles(mediaEntities);
        if (!cleaned) {
            log.warn("[NetworkingPostService] Post {} eliminado; quedan objetos de media por limpiar en storage.",
                    post.getId());
        }
        return cleaned;
    }

    private NetworkingPost findPost(String postId) {
        if (postId == null || postId.isBlank()) {
            throw new IllegalArgumentException("El identificador de la publicación es obligatorio.");
        }
        return postRepository.findById(postId.trim())
                .map(postMapper::toDomain)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada: " + postId));
    }

    private NetworkingPostDto toDto(
            NetworkingPost post,
            String viewerCode,
            boolean adminViewer,
            List<NetworkingPostMediaDto> mediaDtos) {
        boolean isAgent = "AGENT".equalsIgnoreCase(post.getActorType());
        StudentProfile author = isAgent ? null : findAuthor(post.getAuthorCode());
        StudyBeacon beacon = post.getBeaconId() == null
                ? null
                : beaconRepository.findById(post.getBeaconId()).orElse(null);
        return postMapper.toDto(post, author, beacon, viewerCode, adminViewer, mediaDtos);
    }

    /** Media READY agrupada por post en UNA consulta batch (feed sin N+1, sin binarios). */
    private Map<String, List<NetworkingPostMediaDto>> mediaDtosByPost(List<String> postIds) {
        if (postIds == null || postIds.isEmpty() || mediaRepository == null) {
            return Map.of();
        }
        List<NetworkingPostMediaEntity> rows = mediaRepository
                .findByPostIdInAndStatusOrderByPostIdAscSortOrderAscCreatedAtAsc(
                        postIds, NetworkingMediaService.STATUS_READY);
        if (rows == null || rows.isEmpty()) {
            return Map.of();
        }
        Map<String, List<NetworkingPostMediaEntity>> grouped = rows.stream()
                .filter(row -> row.getPostId() != null)
                .collect(Collectors.groupingBy(NetworkingPostMediaEntity::getPostId));
        Map<String, List<NetworkingPostMediaDto>> result = new java.util.HashMap<>();
        grouped.forEach((postId, entities) -> result.put(postId, entities.stream()
                .map(networkingMediaService::toDto)
                .filter(Objects::nonNull)
                .toList()));
        return result;
    }

    private List<NetworkingPostMediaEntity> findMediaOfPost(String postId) {
        if (mediaRepository == null || postId == null) {
            return List.of();
        }
        List<NetworkingPostMediaEntity> rows = mediaRepository.findByPostId(postId);
        return rows != null ? new ArrayList<>(rows) : List.of();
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
