package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * Perfil público de un estudiante, recortado en el servidor según la relación con
 * quien mira: los canales de contacto solo vienen para SELF o CONNECTION (match
 * aceptado); los cursos/horario completos nunca viajan aquí (solo la intersección
 * compartida con el espectador). Un usuario en modo invisible expone solo su
 * identidad mínima salvo conexión.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PublicStudentProfileDto {

    @JsonProperty("student_code")
    private String studentCode;

    @JsonProperty("full_name")
    private String fullName;

    @JsonProperty("avatar_letter")
    private String avatarLetter;

    @JsonProperty("avatar_url")
    private String avatarUrl;

    @JsonProperty("avatar_color")
    private String avatarColor;

    private String bio;

    private String career;

    private String campus;

    private Integer cycle;

    private List<String> skills;

    @JsonProperty("match_intent")
    private String matchIntent;

    /** SELF | CONNECTION | PENDING_IN | PENDING_OUT | NONE */
    private String relation;

    @JsonProperty("shared_courses")
    private List<String> sharedCourses;

    @JsonProperty("shared_window_label")
    private String sharedWindowLabel;

    @JsonProperty("contact_channels")
    private Map<String, String> contactChannels;

    private Stats stats;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Stats {
        @JsonProperty("posts_count")
        private long postsCount;

        @JsonProperty("beacons_hosted_count")
        private long beaconsHostedCount;

        @JsonProperty("listings_count")
        private long listingsCount;
    }
}
