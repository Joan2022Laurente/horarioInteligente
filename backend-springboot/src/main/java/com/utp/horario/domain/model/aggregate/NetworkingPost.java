package com.utp.horario.domain.model.aggregate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

/** Publicación social de un estudiante verificado dentro de Study Match. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NetworkingPost {

    private String id;
    private String authorCode;
    private String actorType;
    private String category;
    private String content;
    private String courseName;
    private String beaconId;
    private String parentPostId;
    private LocalDateTime createdAt;

    @Builder.Default
    private Set<String> likedByCodes = new LinkedHashSet<>();
}
