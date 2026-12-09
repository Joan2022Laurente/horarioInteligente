package com.utp.horario.application.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.StudentProfile;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NetworkingPostServiceTest {

    private final JPANetworkingPostRepository postRepository = mock(JPANetworkingPostRepository.class);
    private final IStudentRepository studentRepository = mock(IStudentRepository.class);
    private final IStudyBeaconRepository beaconRepository = mock(IStudyBeaconRepository.class);
    private final UtopikAgentIdentity agentIdentity = mock(UtopikAgentIdentity.class);
    private final JPANetworkingPostMediaRepository mediaRepository = mock(JPANetworkingPostMediaRepository.class);
    private final NetworkingMediaService networkingMediaService = mock(NetworkingMediaService.class);
    private final NetworkingPostService service = new NetworkingPostService(
            postRepository,
            new NetworkingPostMapper(new ObjectMapper(), agentIdentity),
            studentRepository,
            beaconRepository,
            agentIdentity,
            mediaRepository,
            networkingMediaService
    );

    @BeforeEach
    void setUp() {
        when(agentIdentity.code()).thenReturn("UTOPIK_AGENT");
        when(agentIdentity.displayName()).thenReturn("Utopik Agent");
        when(agentIdentity.avatarColor()).thenReturn("lime");
        when(networkingMediaService.validateAttachable(any(), any())).thenReturn(List.of());
        when(networkingMediaService.attach(any(), any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(networkingMediaService.toDto(any(NetworkingPostMediaEntity.class)))
                .thenAnswer(invocation -> {
                    NetworkingPostMediaEntity entity = invocation.getArgument(0);
                    return NetworkingPostMediaDto.builder()
                            .id(entity.getId())
                            .kind(entity.getMediaKind())
                            .originalUrl("https://cdn.example.test/" + entity.getOriginalPath())
                            .thumbnailUrl("https://cdn.example.test/" + entity.getThumbnailPath())
                            .build();
                });
        when(networkingMediaService.deleteObjectFiles(any())).thenReturn(true);
        when(mediaRepository.findByPostIdInAndStatusOrderByPostIdAscSortOrderAscCreatedAtAsc(any(), any()))
                .thenReturn(List.of());
        when(mediaRepository.findByPostId(any())).thenReturn(List.of());
    }

    @Test
    void toggleLikeKeepsOneCodePerStudentAndCanUndo() {
        StudentProfile author = StudentProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .build();
        AtomicReference<NetworkingPostEntity> current = new AtomicReference<>(NetworkingPostEntity.builder()
                .id("post-1")
                .authorCode("U23307609")
                .category("PROYECTO")
                .content("Busco equipo para el proyecto final")
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build());

        when(studentRepository.findByStudentCode("U23307609")).thenReturn(Optional.of(author));
        when(postRepository.findById("post-1")).thenAnswer(invocation -> Optional.of(current.get()));
        when(postRepository.save(any(NetworkingPostEntity.class))).thenAnswer(invocation -> {
            NetworkingPostEntity saved = invocation.getArgument(0);
            current.set(saved);
            return saved;
        });

        NetworkingPostDto liked = service.toggleLike("post-1", "U23307609", false);
        assertTrue(liked.isLikedByMe());
        assertEquals(1, liked.getLikeCount());

        NetworkingPostDto unliked = service.toggleLike("post-1", "U23307609", false);
        assertFalse(unliked.isLikedByMe());
        assertEquals(0, unliked.getLikeCount());
    }

    @Test
    void agentPostUsesOfficialIdentityWithoutAStudentRow() {
        when(postRepository.save(any(NetworkingPostEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CreateNetworkingPostRequest request = new CreateNetworkingPostRequest();
        request.setCategory("AVISO");
        request.setContent("Actualización oficial de la aplicación");

        NetworkingPostDto dto = service.createPost("U23307609", request, true);

        assertEquals("UTOPIK_AGENT", dto.getAuthorCode());
        assertEquals("AGENT", dto.getActorType());
        assertTrue(dto.isOfficialAgent());
        assertEquals("Utopik Agent", dto.getAuthorName());
        assertEquals("lime", dto.getAvatarColor());
    }

    @Test
    void agentLikeIsStoredUnderTheAgentCode() {
        AtomicReference<NetworkingPostEntity> current = new AtomicReference<>(NetworkingPostEntity.builder()
                .id("post-1")
                .authorCode("U23307609")
                .actorType("STUDENT")
                .category("AVISO")
                .content("Aviso")
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build());
        when(postRepository.findById("post-1")).thenAnswer(invocation -> Optional.of(current.get()));
        when(postRepository.save(any(NetworkingPostEntity.class))).thenAnswer(invocation -> {
            NetworkingPostEntity saved = invocation.getArgument(0);
            current.set(saved);
            return saved;
        });

        NetworkingPostDto dto = service.toggleLike("post-1", "U23307609", true);

        assertTrue(dto.isLikedByAgent());
        assertEquals(1, dto.getLikeCount());
    }

    @Test
    void deletingAnAgentPostRequiresAdmin() {
        when(postRepository.findById("post-agent")).thenReturn(Optional.of(NetworkingPostEntity.builder()
                .id("post-agent")
                .authorCode("UTOPIK_AGENT")
                .actorType("AGENT")
                .category("AVISO")
                .content("Aviso oficial")
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build()));

        assertThrows(AccessDeniedException.class, () -> service.deletePost("post-agent", "U23307609", false));
        service.deletePost("post-agent", "U23307609", true);
        verify(postRepository).deleteById("post-agent");
    }

    @Test
    void dtoSerializesFrontendContractNames() throws Exception {
        NetworkingPostDto dto = NetworkingPostDto.builder()
                .id("post-1")
                .authorCode("U23307609")
                .verified(true)
                .likedByMe(true)
                .likeCount(3)
                .build();

        String json = new ObjectMapper().writeValueAsString(dto);

        assertTrue(json.contains("\"is_verified\":true"));
        assertTrue(json.contains("\"liked_by_me\":true"));
        assertTrue(json.contains("\"like_count\":3"));
    }

    @Test
    void deleteRejectsStudentsWhoAreNotTheAuthor() {
        when(postRepository.findById("post-1")).thenReturn(Optional.of(NetworkingPostEntity.builder()
                .id("post-1")
                .authorCode("U23307609")
                .category("IDEA")
                .content("Una idea")
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build()));

        assertThrows(AccessDeniedException.class, () -> service.deletePost("post-1", "U23238787", false));
        verify(postRepository, never()).deleteById("post-1");
    }

    @Test
    void imageOnlyPostIsAllowedAndDtoCarriesMedia() {
        NetworkingPostMediaEntity media = NetworkingPostMediaEntity.builder()
                .id("media-1")
                .ownerCode("U23307609")
                .mediaKind("IMAGE")
                .status("PENDING")
                .storageBucket("networking")
                .originalPath("networking/U23307609/2026/12/media-1/original.webp")
                .thumbnailPath("networking/U23307609/2026/12/media-1/thumb.webp")
                .mimeType("image/webp")
                .originalSizeBytes(1024L)
                .sortOrder(0)
                .createdAt(LocalDateTime.now())
                .build();
        when(networkingMediaService.validateAttachable(any(), any())).thenReturn(List.of(media));
        when(postRepository.save(any(NetworkingPostEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CreateNetworkingPostRequest request = new CreateNetworkingPostRequest();
        request.setCategory("PROYECTO");
        request.setContent(null);
        request.setMediaIds(List.of("media-1"));

        NetworkingPostDto dto = service.createPost("U23307609", request, false);

        assertEquals("", dto.getContent());
        assertEquals(1, dto.getMedia().size());
        assertEquals("media-1", dto.getMedia().get(0).getId());
        assertEquals("IMAGE", dto.getMedia().get(0).getKind());
    }

    @Test
    void textOnlyPostHasEmptyMediaList() {
        when(postRepository.save(any(NetworkingPostEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CreateNetworkingPostRequest request = new CreateNetworkingPostRequest();
        request.setCategory("IDEA");
        request.setContent("Una idea sin adjuntos");

        NetworkingPostDto dto = service.createPost("U23307609", request, false);

        assertEquals("Una idea sin adjuntos", dto.getContent());
        assertTrue(dto.getMedia().isEmpty());
    }

    @Test
    void replyWithMediaIsRejected() {
        when(postRepository.findById("post-parent")).thenReturn(Optional.of(NetworkingPostEntity.builder()
                .id("post-parent")
                .authorCode("U23307609")
                .actorType("STUDENT")
                .category("IDEA")
                .content("Post padre")
                .likedByCodes("[]")
                .createdAt(LocalDateTime.now())
                .build()));

        CreateNetworkingPostRequest request = new CreateNetworkingPostRequest();
        request.setContent("Respuesta con foto");
        request.setParentPostId("post-parent");
        request.setMediaIds(List.of("media-1"));

        assertThrows(IllegalArgumentException.class, () -> service.createPost("U23307609", request, false));
        verify(postRepository, never()).save(any(NetworkingPostEntity.class));
    }

    @Test
    void emptyPostWithoutTextOrMediaIsRejected() {
        CreateNetworkingPostRequest request = new CreateNetworkingPostRequest();
        request.setCategory("IDEA");
        request.setContent("  ");

        assertThrows(IllegalArgumentException.class, () -> service.createPost("U23307609", request, false));
        verify(postRepository, never()).save(any(NetworkingPostEntity.class));
    }
}
