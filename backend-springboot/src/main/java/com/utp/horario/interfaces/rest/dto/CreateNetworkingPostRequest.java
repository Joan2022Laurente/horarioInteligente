package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class CreateNetworkingPostRequest {

    private String category;
    private String content;

    @JsonProperty("course_name")
    private String courseName;

    @JsonProperty("beacon_id")
    private String beaconId;

    @JsonProperty("parent_post_id")
    private String parentPostId;
}
