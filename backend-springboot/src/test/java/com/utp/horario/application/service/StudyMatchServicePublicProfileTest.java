package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.infrastructure.entities.StudyMatchRequestEntity;
import com.utp.horario.infrastructure.mappers.NetworkingProfileMapper;
import com.utp.horario.infrastructure.repositories.JPAMarketplaceRepository;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostRepository;
import com.utp.horario.infrastructure.repositories.JPAStudyBeaconRepository;
import com.utp.horario.infrastructure.repositories.JPAStudyMatchRequestRepository;
import com.utp.horario.interfaces.rest.dto.PublicStudentProfileDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Privacidad del perfil público: sin relación no viajan canales ni la lista completa
 * de cursos/ventanas del otro; con conexión aceptada sí; ghost expone solo identidad.
 */
class StudyMatchServicePublicProfileTest {

    private static final String VIEWER = "U23307609";
    private static final String TARGET = "U23238787";

    private final JPAStudyMatchRequestRepository matchRepository = mock(JPAStudyMatchRequestRepository.class);
    private final INetworkingProfileRepository profileRepository = mock(INetworkingProfileRepository.class);
    private final IStudentRepository studentRepository = mock(IStudentRepository.class);
    private final NetworkingProfileMapper profileMapper = mock(NetworkingProfileMapper.class);
    private final JPANetworkingPostRepository postRepository = mock(JPANetworkingPostRepository.class);
    private final JPAStudyBeaconRepository beaconRepository = mock(JPAStudyBeaconRepository.class);
    private final JPAMarketplaceRepository marketplaceRepository = mock(JPAMarketplaceRepository.class);

    private StudyMatchService service;

    @BeforeEach
    void setUp() {
        service = new StudyMatchService(matchRepository, profileRepository, studentRepository, profileMapper,
                postRepository, beaconRepository, marketplaceRepository);
        when(postRepository.countByAuthorCode(TARGET)).thenReturn(3L);
        when(beaconRepository.countByHostId(TARGET)).thenReturn(1L);
        when(marketplaceRepository.countBySellerCodeIgnoreCase(TARGET)).thenReturn(0L);
        when(profileRepository.findById(VIEWER)).thenReturn(Optional.of(viewerProfile()));
        when(matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(VIEWER, VIEWER))
                .thenReturn(List.of());
    }

    @Test
    void withoutRelationContactsAreHiddenAndOnlySharedCoursesAreExposed() {
        stubTarget(false);

        PublicStudentProfileDto dto = service.getPublicProfile(VIEWER, TARGET);

        assertEquals("NONE", dto.getRelation());
        assertNull(dto.getContactChannels(), "Un no-contacto jamás recibe canales, ni ocultos en UI");
        assertEquals(List.of("GESTIÓN DEL SERVICIO TI", "DESARROLLO WEB INTEGRADO"), dto.getSharedCourses());
        assertEquals("Jueves 12:30 – 16:00", dto.getSharedWindowLabel());
        assertEquals(3L, dto.getStats().getPostsCount());
    }

    @Test
    void acceptedConnectionReceivesRegisteredChannels() {
        stubTarget(false);
        when(matchRepository.findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(VIEWER, VIEWER))
                .thenReturn(List.of(StudyMatchRequestEntity.builder()
                        .id("mreq-1").requesterCode(VIEWER).targetCode(TARGET)
                        .status("ACCEPTED").createdAt(LocalDateTime.now()).build()));

        PublicStudentProfileDto dto = service.getPublicProfile(VIEWER, TARGET);

        assertEquals("CONNECTION", dto.getRelation());
        assertEquals("999888777", dto.getContactChannels().get("whatsapp"));
        assertEquals("u23238787@utp.edu.pe", dto.getContactChannels().get("email"));
    }

    @Test
    void ghostTargetExposesOnlyMinimalIdentityToStrangers() {
        stubTarget(true);

        PublicStudentProfileDto dto = service.getPublicProfile(VIEWER, TARGET);

        assertEquals("NONE", dto.getRelation());
        assertNull(dto.getBio());
        assertNull(dto.getSkills());
        assertNull(dto.getSharedWindowLabel());
        assertNull(dto.getContactChannels());
        assertNull(dto.getStats());
        assertTrue(dto.getSharedCourses().isEmpty());
    }

    @Test
    void selfSeesOwnContactsAndFullCourseList() {
        stubTarget(false);
        when(profileRepository.findById(TARGET)).thenReturn(Optional.of(targetProfile(false)));
        when(studentRepository.findByStudentCode(TARGET)).thenReturn(Optional.of(targetStudent()));

        PublicStudentProfileDto dto = service.getPublicProfile(TARGET, TARGET);

        assertEquals("SELF", dto.getRelation());
        assertEquals(3, dto.getSharedCourses().size());
        assertEquals("999888777", dto.getContactChannels().get("whatsapp"));
    }

    private void stubTarget(boolean ghost) {
        when(profileRepository.findById(TARGET)).thenReturn(Optional.of(targetProfile(ghost)));
        when(studentRepository.findByStudentCode(TARGET)).thenReturn(Optional.of(targetStudent()));
    }

    private StudentNetworkingProfile viewerProfile() {
        return StudentNetworkingProfile.builder()
                .studentCode(VIEWER)
                .fullName("Joan Callañaupa")
                .enrolledCoursesJson("[\"GESTIÓN DEL SERVICIO TI\",\"DESARROLLO WEB INTEGRADO\"]")
                .freeWindowsJson("[{\"dayNumber\":4,\"dayName\":\"Jueves\",\"startTime\":\"12:30\",\"endTime\":\"18:00\"}]")
                .build();
    }

    private StudentNetworkingProfile targetProfile(boolean ghost) {
        return StudentNetworkingProfile.builder()
                .studentCode(TARGET)
                .fullName("Jhade Aquino")
                .career("Ing. de Sistemas e Informática")
                .campus("Lima Centro")
                .cycle(8)
                .bio("Compañera de clase")
                .skillsJson("[\"Python\"]")
                .matchIntent("STUDY_BUDDY")
                .ghostMode(ghost)
                .enrolledCoursesJson("[\"HERRAMIENTAS DE DESARROLLO\",\"GESTIÓN DEL SERVICIO TI\",\"DESARROLLO WEB INTEGRADO\"]")
                .freeWindowsJson("[{\"dayNumber\":4,\"dayName\":\"Jueves\",\"startTime\":\"12:30\",\"endTime\":\"16:00\"}]")
                .contactChannelsJson("{\"discord\":\"jhade#1\"}")
                .build();
    }

    private StudentProfile targetStudent() {
        return StudentProfile.builder()
                .studentCode(TARGET)
                .fullName("Jhade Aquino")
                .career("Ing. de Sistemas e Informática")
                .campus("Lima Centro")
                .currentCycle(8)
                .phoneWhatsapp("999888777")
                .email("u23238787@utp.edu.pe")
                .build();
    }
}
