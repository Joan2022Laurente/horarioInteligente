package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.NetworkingApplicationService;
import com.utp.horario.application.service.NetworkingPostService;
import com.utp.horario.application.service.StudyMatchService;
import com.utp.horario.domain.model.aggregate.StudentNetworkingProfile;
import com.utp.horario.domain.model.aggregate.StudyBeacon;
import com.utp.horario.infrastructure.mappers.NetworkingProfileMapper;
import com.utp.horario.infrastructure.mappers.StudyBeaconMapper;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import com.utp.horario.interfaces.rest.dto.CreateBeaconRequest;
import com.utp.horario.interfaces.rest.dto.CreateNetworkingPostRequest;
import com.utp.horario.interfaces.rest.dto.NetworkingPostDto;
import com.utp.horario.interfaces.rest.dto.PublicStudentProfileDto;
import com.utp.horario.interfaces.rest.dto.StudentNetworkingProfileDto;
import com.utp.horario.interfaces.rest.dto.StudyBeaconDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.RequestMatchBody;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.RespondMatchBody;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchItemDto;
import com.utp.horario.interfaces.rest.dto.StudyMatchDtos.StudyMatchOverviewDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * API REST del Networking Universitario (Fase 1.0). Doble ruteo institucional
 * ({@code /networking} y {@code /api/v1/networking}) idéntico al módulo
 * Marketplace. Toda mutación liga la identidad al token JWT vía
 * {@code @CurrentStudent}: el cuerpo NUNCA decide quién es el anfitrión ni de
 * quién es el perfil (prevención IDOR/BOLA).
 */
@Tag(name = "05. Networking Presencial", description = "Mesas de estudio en campus (Study Beacons) y Matching Dual")
@Slf4j
@RestController
@RequestMapping({"/networking", "/api/v1/networking"})
@RequiredArgsConstructor
public class NetworkingController {

    private final NetworkingApplicationService networkingService;
    private final StudyMatchService studyMatchService;
    private final NetworkingPostService networkingPostService;
    private final StudyBeaconMapper beaconMapper;
    private final NetworkingProfileMapper profileMapper;
    private final AdminAccessService adminAccessService;

    /** Mesas de estudio activas; {@code campus} opcional filtra la sede. */
    @GetMapping("/beacons")
    public ResponseEntity<ApiResponse<List<StudyBeaconDto>>> getBeacons(
            @CurrentStudent(required = false) String studentId,
            @RequestParam(required = false) String campus) {
        List<StudyBeacon> beacons = networkingService.listActiveBeacons(campus);
        List<StudyBeaconDto> dtos = beacons.stream()
                .map(beacon -> withViewerFlags(beaconMapper.toDto(beacon), beacon, studentId))
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(dtos));
    }

    /** Crea una Mesa de Estudio con el estudiante del token como anfitrión. */
    @PostMapping("/beacons")
    public ResponseEntity<ApiResponse<StudyBeaconDto>> createBeacon(
            @CurrentStudent String hostId,
            @RequestBody CreateBeaconRequest request) {
        if (request == null) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El cuerpo de la petición es obligatorio para crear la mesa."));
        }
        StudyBeacon created = networkingService.createBeacon(
                hostId,
                request.getCampus(),
                request.getCategory(),
                request.getLocationName(),
                request.getCourseName(),
                request.getSectionCode(),
                request.getObjective(),
                request.getMaxCollaborators(),
                request.getEvaluationCode(),
                request.getEvaluationName(),
                request.getEvaluationDate());
        return ResponseEntity.ok(ApiResponse.ok("Mesa de estudio creada exitosamente",
                withViewerFlags(beaconMapper.toDto(created), created, hostId)));
    }

    /** El estudiante autenticado se une a una mesa; el agregado decide el aforo. */
    @PostMapping("/beacons/{id}/join")
    public ResponseEntity<ApiResponse<StudyBeaconDto>> joinBeacon(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        StudyBeacon updated = networkingService.joinBeacon(id, studentId);
        return ResponseEntity.ok(ApiResponse.ok("Te uniste a la mesa de estudio",
                withViewerFlags(beaconMapper.toDto(updated), updated, studentId)));
    }

    /** El estudiante autenticado abandona la mesa de estudio liberando un cupo. */
    @PostMapping("/beacons/{id}/leave")
    public ResponseEntity<ApiResponse<StudyBeaconDto>> leaveBeacon(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        StudyBeacon updated = networkingService.leaveBeacon(id, studentId);
        return ResponseEntity.ok(ApiResponse.ok("Has salido de la mesa de estudio",
                withViewerFlags(beaconMapper.toDto(updated), updated, studentId)));
    }

    /** El anfitrión cancela y elimina la mesa de estudio que convocó. */
    @DeleteMapping("/beacons/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteBeacon(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        networkingService.cancelBeacon(id, studentId);
        return ResponseEntity.ok(ApiResponse.ok("Mesa de estudio cancelada exitosamente", null));
    }

    /** Feed social de Study Match con filtros opcionales y datos reales del autor. */
    @GetMapping("/posts")
    public ResponseEntity<ApiResponse<List<NetworkingPostDto>>> getPosts(
            @CurrentStudent String studentId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String campus,
            @RequestParam(required = false) String authorCode,
            @RequestParam(required = false) String course) {
        return ResponseEntity.ok(ApiResponse.ok(
                networkingPostService.listPosts(studentId, category, campus, authorCode, course,
                        adminAccessService.isAdmin(studentId))));
    }

    /** Crea una publicación del estudiante o, si es admin y lo pide, de Utopik Agent. */
    @PostMapping("/posts")
    public ResponseEntity<ApiResponse<NetworkingPostDto>> createPost(
            @CurrentStudent String studentId,
            @RequestBody CreateNetworkingPostRequest request,
            @RequestParam(defaultValue = "false") boolean asAgent) {
        if (asAgent) adminAccessService.requireAdmin(studentId);
        NetworkingPostDto created = networkingPostService.createPost(studentId, request, asAgent);
        return ResponseEntity.ok(ApiResponse.ok("Publicación creada", created));
    }

    /** Alterna el like del actor autenticado; el conjunto persistido evita duplicados. */
    @PostMapping("/posts/{id}/like")
    public ResponseEntity<ApiResponse<NetworkingPostDto>> togglePostLike(
            @CurrentStudent String studentId,
            @PathVariable String id,
            @RequestParam(defaultValue = "false") boolean asAgent) {
        if (asAgent) adminAccessService.requireAdmin(studentId);
        return ResponseEntity.ok(ApiResponse.ok(
                "Like actualizado", networkingPostService.toggleLike(id, studentId, asAgent)));
    }

    /** Elimina una publicación; su autor real o un admin de Utopik Agent. */
    @DeleteMapping("/posts/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePost(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        boolean mediaCleaned = networkingPostService.deletePost(id, studentId, adminAccessService.isAdmin(studentId));
        String message = mediaCleaned
                ? "Publicación eliminada"
                : "Publicación eliminada; no se pudieron limpiar todas las imágenes almacenadas";
        return ResponseEntity.ok(ApiResponse.ok(message, null));
    }

    /** Perfiles candidatos REALES para el Matching Dual (canales ocultos hasta match mutuo ACCEPTED). */
    @GetMapping("/profiles")
    public ResponseEntity<ApiResponse<List<StudentNetworkingProfileDto>>> getProfiles(
            @CurrentStudent String studentId,
            @RequestParam(required = false) String campus) {
        Set<String> acceptedPartners = studyMatchService.findAcceptedPartnerCodes(studentId);
        List<StudentNetworkingProfile> profiles = new ArrayList<>(networkingService.listEligibleProfiles(studentId, campus));
        Set<String> listedCodes = new HashSet<>();
        for (StudentNetworkingProfile profile : profiles) {
            if (profile.getStudentCode() != null) {
                listedCodes.add(profile.getStudentCode().toUpperCase());
            }
        }
        // Una conexión aceptada sigue visible aunque el compañero active ghost mode o cambie de sede.
        for (String partnerCode : acceptedPartners) {
            if (listedCodes.add(partnerCode)) {
                networkingService.getProfile(partnerCode).ifPresent(profiles::add);
            }
        }
        List<StudentNetworkingProfileDto> dtos = profiles.stream()
                .map(profileMapper::toDto)
                .map(dto -> studyMatchService.sanitizeContactForViewer(dto, studentId, acceptedPartners))
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(dtos));
    }

    /**
     * Perfil público de un estudiante recortado por relación en el servidor: sin canales
     * de contacto salvo SELF/CONNECTION, sin su lista completa de cursos/horario (solo la
     * intersección compartida con quien mira), y mínimo si está en modo invisible.
     */
    @GetMapping("/profiles/{code}")
    public ResponseEntity<ApiResponse<PublicStudentProfileDto>> getPublicProfile(
            @CurrentStudent String studentId,
            @PathVariable String code) {
        return ResponseEntity.ok(ApiResponse.ok(studyMatchService.getPublicProfile(studentId, code)));
    }

    /** Estado de solicitudes enviadas, recibidas y matches mutuos aceptados del estudiante. */
    @GetMapping("/matches")
    public ResponseEntity<ApiResponse<StudyMatchOverviewDto>> getMatchesOverview(
            @CurrentStudent String studentId) {
        return ResponseEntity.ok(ApiResponse.ok(studyMatchService.getOverview(studentId)));
    }

    /** Envía una solicitud de match; se concreta al instante si ya existe una solicitud inversa pendiente. */
    @PostMapping("/matches/request")
    public ResponseEntity<ApiResponse<StudyMatchItemDto>> requestMatch(
            @CurrentStudent String studentId,
            @RequestBody RequestMatchBody body) {
        if (body == null || body.getTargetCode() == null || body.getTargetCode().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El código del compañero es obligatorio."));
        }
        try {
            StudyMatchItemDto result = studyMatchService.requestMatch(studentId, body.getTargetCode());
            return ResponseEntity.ok(ApiResponse.ok("Solicitud procesada", result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ApiResponse.fail(e.getMessage()));
        }
    }

    /** Acepta o rechaza una solicitud de match recibida. */
    @PostMapping("/matches/{id}/respond")
    public ResponseEntity<ApiResponse<StudyMatchItemDto>> respondToMatch(
            @CurrentStudent String studentId,
            @PathVariable String id,
            @RequestBody RespondMatchBody body) {
        if (body == null || body.getAction() == null || body.getAction().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("La acción es obligatoria (ACCEPT o REJECT)."));
        }
        try {
            StudyMatchItemDto result = studyMatchService.respondToMatch(studentId, id, body.getAction());
            return ResponseEntity.ok(ApiResponse.ok("Respuesta registrada", result));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(403).body(ApiResponse.fail(e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ApiResponse.fail(e.getMessage()));
        }
    }

    /** Perfil de networking persistido del estudiante autenticado (preferencias reales). */
    @GetMapping("/profile/me")
    public ResponseEntity<ApiResponse<StudentNetworkingProfileDto>> getMyProfile(
            @CurrentStudent String studentId) {
        StudentNetworkingProfileDto profile = networkingService.getProfile(studentId)
                .map(profileMapper::toDto)
                .orElse(null);
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    /** Upsert del perfil de networking del estudiante autenticado (identidad por token). */
    @PostMapping("/profile/sync")
    public ResponseEntity<ApiResponse<StudentNetworkingProfileDto>> syncProfile(
            @CurrentStudent String studentId,
            @RequestBody StudentNetworkingProfileDto request) {
        if (request == null) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El cuerpo del perfil de networking es obligatorio."));
        }
        StudentNetworkingProfile incoming = profileMapper.toDomain(request);
        StudentNetworkingProfile saved = networkingService.syncProfile(studentId, incoming);
        return ResponseEntity.ok(ApiResponse.ok("Perfil de networking sincronizado", profileMapper.toDto(saved)));
    }

    private StudyBeaconDto withViewerFlags(StudyBeaconDto dto, StudyBeacon beacon, String viewerCode) {
        if (dto == null) return null;
        dto.setHostViewer(beacon.isHost(viewerCode));
        dto.setMemberViewer(beacon.isMember(viewerCode));
        return dto;
    }
}
