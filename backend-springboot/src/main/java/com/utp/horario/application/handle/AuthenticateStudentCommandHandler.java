package com.utp.horario.application.handle;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.command.AuthenticateStudentCommand;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.exceptions.StudentNotFoundException;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.domain.model.repositories.IUtpPortalGateway;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Base64;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthenticateStudentCommandHandler {

    private final IStudentRepository repository;
    private final IUtpPortalGateway utpPortalGateway;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public StudentProfile handle(AuthenticateStudentCommand command) {
        StudentProfile profile = utpPortalGateway.login(command.getUsername(), command.getPassword());
        String token = profile != null ? profile.getToken() : null;
        if (profile != null && (profile.getCurrentCycle() == null || profile.getCurrentCycle() <= 1) && token != null) {
            utpPortalGateway.fetchRelativeCycle(token).ifPresent(profile::setCurrentCycle);
        }
        StudentProfile saved = repository.save(profile);
        if (saved != null && token != null) {
            saved.setToken(token);
        }
        return saved != null ? saved : profile;
    }

    public StudentProfile authenticateWithToken(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Token de autenticación requerido");
        }
        String cleanToken = token.trim();
        if (cleanToken.toLowerCase().startsWith("bearer ")) {
            cleanToken = cleanToken.substring(7).trim();
        }
        if (cleanToken.startsWith("\"") && cleanToken.endsWith("\"") && cleanToken.length() > 2) {
            cleanToken = cleanToken.substring(1, cleanToken.length() - 1).trim();
        }
        token = cleanToken;

        if (token.contains(".")) {
            try {
                String[] parts = token.split("\\.");
                if (parts.length >= 2) {
                    byte[] decoded = Base64.getUrlDecoder().decode(parts[1]);
                    JsonNode payload = objectMapper.readTree(decoded);
                    String studentCode = payload.hasNonNull("preferred_username") 
                            ? payload.path("preferred_username").asText().toUpperCase() 
                            : "";
                    String name = payload.hasNonNull("name") 
                            ? payload.path("name").asText() 
                            : (payload.hasNonNull("given_name") ? payload.path("given_name").asText() : studentCode);
                    String email = payload.hasNonNull("email")
                            ? payload.path("email").asText()
                            : "";
                    String userId = payload.hasNonNull("userId") 
                            ? payload.path("userId").asText() 
                            : (payload.hasNonNull("sub") ? payload.path("sub").asText() : (!studentCode.isBlank() ? "usr-" + studentCode.toLowerCase() : "usr-guest"));

                    String career = payload.hasNonNull("career") ? payload.path("career").asText() : (payload.hasNonNull("carrera") ? payload.path("carrera").asText() : "");
                    String campus = payload.hasNonNull("campus") ? payload.path("campus").asText() : (payload.hasNonNull("campusDesc") ? payload.path("campusDesc").asText() : (payload.hasNonNull("sede") ? payload.path("sede").asText() : ""));
                    Integer cycle = payload.hasNonNull("cycle")
                            ? Integer.valueOf(payload.path("cycle").asInt(0))
                            : (payload.hasNonNull("ciclo") ? Integer.valueOf(payload.path("ciclo").asInt(0)) : null);
                    if (cycle != null && cycle <= 0) {
                        cycle = null;
                    }

                    String phoneWhatsapp = null;
                    String avatarUrl = null;
                    String avatarColor = null;
                    String socialLink = null;
                    String campusLocation = null;
                    String bio = null;

                    if (!studentCode.isBlank()) {
                        Optional<StudentProfile> existingOpt = repository.findByStudentCode(studentCode);
                        if (existingOpt.isPresent()) {
                            StudentProfile existing = existingOpt.get();
                            if (career.isBlank() && existing.getCareer() != null && !existing.getCareer().isBlank()) {
                                career = existing.getCareer();
                            }
                            if (campus.isBlank() && existing.getCampus() != null && !existing.getCampus().isBlank()) {
                                campus = existing.getCampus();
                            }
                            if ((cycle == null || cycle <= 1) && existing.getCurrentCycle() != null && existing.getCurrentCycle() > 1) {
                                cycle = existing.getCurrentCycle();
                            }
                            if ((name.isBlank() || name.equalsIgnoreCase(studentCode)) && existing.getFullName() != null && !existing.getFullName().equalsIgnoreCase(studentCode)) {
                                name = existing.getFullName();
                            }
                            phoneWhatsapp = existing.getPhoneWhatsapp();
                            avatarUrl = existing.getAvatarUrl();
                            avatarColor = existing.getAvatarColor();
                            socialLink = existing.getSocialLink();
                            campusLocation = existing.getCampusLocation();
                            bio = existing.getBio();
                        }
                    }

                    if ((cycle == null || cycle <= 1) && utpPortalGateway != null) {
                        cycle = utpPortalGateway.fetchRelativeCycle(token).orElse(cycle);
                    }

                    StudentProfile profile = StudentProfile.builder()
                            .id(userId)
                            .studentCode(studentCode)
                            .fullName(name)
                            .email(email)
                            .career(career)
                            .campus(campus)
                            .currentCycle(cycle)
                            .phoneWhatsapp(phoneWhatsapp)
                            .avatarUrl(avatarUrl)
                            .avatarColor(avatarColor)
                            .socialLink(socialLink)
                            .campusLocation(campusLocation)
                            .bio(bio)
                            .token(token)
                            .enrolledCourseCodes(List.of())
                            .build();
                    StudentProfile saved = repository.save(profile);
                    if (saved != null) {
                        saved.setToken(token);
                        return saved;
                    }
                    return profile;
                }
            } catch (Exception e) {
                log.warn("[AuthenticateStudentCommandHandler] Error al parsear JWT: {}", e.getMessage());
            }
        }
        throw new IllegalArgumentException("Token de autenticación UTP inválido o expirado");
    }

    public StudentProfile getProfile(String studentId) {
        return repository.findById(studentId)
                .or(() -> repository.findByStudentCode(studentId))
                .orElseThrow(() -> new StudentNotFoundException("Estudiante no encontrado: " + studentId));
    }
}
