package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
public class CreateNetworkingPostRequest {

    private String category;
    private String content;

    /** Ids de media PENDING emitidos por POST /networking/media (solo del llamante). Nunca URLs externas. */
    @JsonProperty("media_ids")
    private List<String> mediaIds;

    @JsonProperty("course_name")
    private String courseName;

    @JsonProperty("beacon_id")
    private String beaconId;

    @JsonProperty("parent_post_id")
    private String parentPostId;
}
