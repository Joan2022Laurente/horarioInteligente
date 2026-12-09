package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Adjunto multimedia de una publicación. Las URLs se derivan en el servidor
 * desde las rutas de storage; el cliente nunca las construye ni las envía.
 * En V1 solo existe kind=IMAGE (video desactivado).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class NetworkingPostMediaDto {

    private String id;

    private String kind;

    @JsonProperty("original_url")
    private String originalUrl;

    @JsonProperty("thumbnail_url")
    private String thumbnailUrl;

    private Integer width;

    private Integer height;
}
