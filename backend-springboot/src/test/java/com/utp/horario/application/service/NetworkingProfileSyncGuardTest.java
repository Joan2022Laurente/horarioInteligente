package com.utp.horario.application.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.INetworkingProfileRepository;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IStudyBeaconRepository;
import com.utp.horario.interfaces.rest.dto.FreeWindowDto;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class NetworkingProfileSyncGuardTest {

    private final IStudyBeaconRepository beaconRepository = mock(IStudyBeaconRepository.class);
    private final INetworkingProfileRepository networkingRepository = mock(INetworkingProfileRepository.class);
    private final IStudentRepository studentRepository = mock(IStudentRepository.class);
    private final NetworkingApplicationService service =
            new NetworkingApplicationService(beaconRepository, networkingRepository, studentRepository);

    @Test
    void preferenceSyncPreservesPersistedScheduleFieldsWhenIncomingListsAreNull() {
        StudentProfile student = StudentProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .email("u23307609@utp.edu.pe")
                .campus("Lima Centro")
                .currentCycle(7)
                .build();
        StudentNetworkingProfile persisted = StudentNetworkingProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .enrolledCoursesJson("[\"SERVICIOS CLOUD\"]")
                .enrolledCourseCodesJson("[\"100000SI97\"]")
                .freeWindowsJson("[{\"dayNumber\":1,\"startTime\":\"16:00\",\"endTime\":\"18:30\"}]")
                .skillsJson("[]")
                .matchIntent("PROJECT_TEAM")
                .contactChannelsJson("{}")
                .build();
        StudentNetworkingProfile incoming = StudentNetworkingProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .enrolledCoursesJson(null)
                .enrolledCourseCodesJson(null)
                .freeWindowsJson(null)
                .skillsJson("[\"Java\"]")
                .matchIntent("STUDY_BUDDY")
                .ghostMode(false)
                .build();

        when(studentRepository.findByStudentCode("U23307609")).thenReturn(Optional.of(student));
        when(networkingRepository.findById("U23307609")).thenReturn(Optional.of(persisted));
        when(networkingRepository.save(any(StudentNetworkingProfile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        StudentNetworkingProfile saved = service.syncProfile("U23307609", incoming);

        assertEquals(persisted.getEnrolledCoursesJson(), saved.getEnrolledCoursesJson());
        assertEquals(persisted.getEnrolledCourseCodesJson(), saved.getEnrolledCourseCodesJson());
        assertEquals(persisted.getFreeWindowsJson(), saved.getFreeWindowsJson());
        assertEquals("[\"Java\"]", saved.getSkillsJson());
        assertEquals("STUDY_BUDDY", saved.getMatchIntent());
    }

    @Test
    void authoritativeStudentFieldsOverrideStaleClientCycleAndCampus() {
        // Caso real E2E 2026-12-09: cliente envía ciclo 1 y sede con formato viejo;
        // el registro persistido (fuente institucional) dice ciclo 8 / Lima Centro.
        StudentProfile student = StudentProfile.builder()
                .studentCode("U23238787")
                .fullName("Jhade Aquino")
                .career("Ing. de Sistemas e Informática")
                .campus("Lima Centro")
                .currentCycle(8)
                .build();
        StudentNetworkingProfile incoming = StudentNetworkingProfile.builder()
                .studentCode("U23238787")
                .fullName("Jhade Aquino")
                .career("Ing. de Sistemas e Informática")
                .campus("Lima Centro - Sede Arequipa")
                .cycle(1)
                .skillsJson("[]")
                .matchIntent("STUDY_BUDDY")
                .build();

        when(studentRepository.findByStudentCode("U23238787")).thenReturn(Optional.of(student));
        when(networkingRepository.findById("U23238787")).thenReturn(Optional.empty());
        when(networkingRepository.save(any(StudentNetworkingProfile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        StudentNetworkingProfile saved = service.syncProfile("U23238787", incoming);

        assertEquals(8, saved.getCycle());
        assertEquals("Lima Centro", saved.getCampus());
    }

    @Test
    void explicitFreeWindowsAreValidatedAndNormalized() throws Exception {
        StudentProfile student = StudentProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .build();
        StudentNetworkingProfile incoming = StudentNetworkingProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .freeWindowsJson("[{\"dayNumber\":1,\"startTime\":\"9:05\",\"endTime\":\"10:15\"}]")
                .build();

        when(studentRepository.findByStudentCode("U23307609")).thenReturn(Optional.of(student));
        when(networkingRepository.findById("U23307609")).thenReturn(Optional.empty());
        when(networkingRepository.save(any(StudentNetworkingProfile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        StudentNetworkingProfile saved = service.syncProfile("U23307609", incoming);
        List<FreeWindowDto> windows = new ObjectMapper().readValue(
                saved.getFreeWindowsJson(), new TypeReference<List<FreeWindowDto>>() {});

        assertEquals("09:05", windows.get(0).getStartTime());
        assertEquals("10:15", windows.get(0).getEndTime());
    }

    @Test
    void invalidFreeWindowRangeFailsFast() {
        StudentProfile student = StudentProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .build();
        StudentNetworkingProfile incoming = StudentNetworkingProfile.builder()
                .studentCode("U23307609")
                .fullName("Joan Callañaupa")
                .campus("Lima Centro")
                .freeWindowsJson("[{\"dayNumber\":1,\"startTime\":\"18:30\",\"endTime\":\"17:00\"}]")
                .build();

        when(studentRepository.findByStudentCode("U23307609")).thenReturn(Optional.of(student));
        when(networkingRepository.findById("U23307609")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.syncProfile("U23307609", incoming));
    }
}
