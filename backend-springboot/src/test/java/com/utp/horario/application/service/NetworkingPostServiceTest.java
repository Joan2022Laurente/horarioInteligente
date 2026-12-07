package com.utp.horario.application.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IStudyBeaconRepository;
import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import com.utp.horario.infrastructure.mappers.NetworkingPostMapper;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostRepository;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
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
    private final NetworkingPostService service = new NetworkingPostService(
            postRepository,
            new NetworkingPostMapper(new ObjectMapper()),
            studentRepository,
            beaconRepository
    );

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

        NetworkingPostDto liked = service.toggleLike("post-1", "U23307609");
        assertTrue(liked.isLikedByMe());
        assertEquals(1, liked.getLikeCount());

        NetworkingPostDto unliked = service.toggleLike("post-1", "U23307609");
        assertFalse(unliked.isLikedByMe());
        assertEquals(0, unliked.getLikeCount());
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

        assertThrows(AccessDeniedException.class, () -> service.deletePost("post-1", "U23238787"));
        verify(postRepository, never()).deleteById("post-1");
    }
}
