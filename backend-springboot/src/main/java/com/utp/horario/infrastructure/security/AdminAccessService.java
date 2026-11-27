package com.utp.horario.infrastructure.security;

import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Guardia centralizada para verificar privilegios ADMIN exclusivamente en servidor.
 * Nunca confía en roles enviados por el cliente.
 */
@Service
@RequiredArgsConstructor
public class AdminAccessService {

    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_STUDENT = "STUDENT";

    private final IStudentRepository studentRepository;

    @Value("${app.security.admin-codes:}")
    private String configuredAdminCodes;

    public boolean isAdmin(String studentCode) {
        if (studentCode == null || studentCode.isBlank()) {
            return false;
        }
        String normalized = studentCode.trim().toUpperCase(Locale.ROOT);
        if (parseAdminCodes().contains(normalized)) {
            return true;
        }
        Optional<StudentProfile> opt = studentRepository.findByStudentCode(normalized);
        if (opt.isEmpty()) {
            opt = studentRepository.findByStudentCode(studentCode.trim());
        }
        return opt.map(p -> ROLE_ADMIN.equalsIgnoreCase(p.getRole())).orElse(false);
    }

    public String resolveEffectiveRole(StudentProfile profile) {
        if (profile == null) {
            return ROLE_STUDENT;
        }
        if (ROLE_ADMIN.equalsIgnoreCase(profile.getRole()) || isAdmin(profile.getStudentCode())) {
            return ROLE_ADMIN;
        }
        return ROLE_STUDENT;
    }

    public void requireAdmin(String studentCode) {
        if (!isAdmin(studentCode)) {
            throw new AccessDeniedException("Acceso denegado: se requieren privilegios de administrador.");
        }
    }

    private Set<String> parseAdminCodes() {
        if (configuredAdminCodes == null || configuredAdminCodes.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(configuredAdminCodes.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .map(s -> s.toUpperCase(Locale.ROOT))
                .collect(Collectors.toSet());
    }
}
