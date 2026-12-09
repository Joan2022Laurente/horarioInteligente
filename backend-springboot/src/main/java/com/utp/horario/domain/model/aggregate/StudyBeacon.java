package com.utp.horario.domain.model.aggregate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Agregado raíz que representa una Mesa de Estudio activa en campus (Study Beacon).
 * Permite a estudiantes organizar sesiones de estudio colaborativo presencial o virtual.
 * La membresía se persiste para que unirse/salir sea idempotente entre recargas.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudyBeacon {
    private String id;
    private String hostId;             // Código del estudiante anfitrión (ej. U23307609)
    private String hostName;           // Nombre del anfitrión
    private String hostAvatar;         // Letra o avatar del anfitrión
    private String campus;             // Sede (ej. Lima Centro)
    private String category;           // ESTUDIO | PROYECTO | SOCIAL | CAFE
    private String locationName;       // Punto específico (ej. Torre A - Piso 8)
    private String courseName;         // Asignatura (ej. Desarrollo Web Integrado)
    private String sectionCode;        // Sección opcional
    private String objective;          // Meta de la sesión (ej. Resolver laboratorio Spring Boot)
    private String evaluationCode;     // Evaluación oficial que prepara la mesa (opcional)
    private String evaluationName;     // Nombre visible de esa evaluación (opcional)
    private String evaluationDate;     // Fecha ISO de la evaluación (opcional)
    private int maxCollaborators;      // Capacidad máxima (ej. 4)
    private int currentCollaborators;  // Integrantes actuales (incluyendo el host)
    private String status;             // 'ACTIVE' | 'FULL' | 'EXPIRED' | 'CANCELLED'
    private LocalDateTime expiresAt;
    private LocalDateTime createdAt;

    @Builder.Default
    private Set<String> memberCodes = new LinkedHashSet<>();

    public boolean isHost(String studentCode) {
        return studentCode != null && hostId != null && hostId.equalsIgnoreCase(studentCode.trim());
    }

    public boolean isMember(String studentCode) {
        if (studentCode == null || studentCode.isBlank()) return false;
        String code = studentCode.trim().toUpperCase();
        return isHost(code) || (memberCodes != null && memberCodes.contains(code));
    }

    /**
     * Une a un colaborador real a la mesa si hay aforo disponible.
     * @return true si se unió con éxito, false si ya estaba llena o no activa.
     */
    public boolean join(String studentCode) {
        if (studentCode == null || studentCode.isBlank()) return false;
        if (isMember(studentCode)) return false;
        if (!"ACTIVE".equalsIgnoreCase(this.status)) {
            return false;
        }
        if (this.currentCollaborators >= this.maxCollaborators) {
            this.status = "FULL";
            return false;
        }
        if (this.memberCodes == null) this.memberCodes = new LinkedHashSet<>();
        this.memberCodes.add(studentCode.trim().toUpperCase());
        this.currentCollaborators++;
        if (this.currentCollaborators >= this.maxCollaborators) {
            this.status = "FULL";
        }
        return true;
    }

    public boolean leave(String studentCode) {
        if (studentCode == null || studentCode.isBlank() || this.memberCodes == null) return false;
        boolean removed = this.memberCodes.remove(studentCode.trim().toUpperCase());
        if (!removed) return false;
        if (this.currentCollaborators > 1) {
            this.currentCollaborators--;
        }
        if ("FULL".equalsIgnoreCase(this.status) && this.currentCollaborators < this.maxCollaborators) {
            this.status = "ACTIVE";
        }
        return true;
    }

    public void cancel() {
        this.status = "CANCELLED";
    }
}
