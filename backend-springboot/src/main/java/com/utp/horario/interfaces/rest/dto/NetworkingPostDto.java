package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/** Publicación social del feed de Study Match con datos reales de su autor. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class NetworkingPostDto {

    private String id;

    @JsonProperty("author_code")
    private String authorCode;

    @JsonProperty("actor_type")
    private String actorType;

    @JsonProperty("is_official_agent")
    private boolean officialAgent;

    @JsonProperty("author_name")
    private String authorName;

    @JsonProperty("author_career")
    private String authorCareer;

    @JsonProperty("author_cycle")
    private Integer authorCycle;

    @JsonProperty("author_campus")
    private String authorCampus;

    @JsonProperty("avatar_url")
    private String avatarUrl;

    @JsonProperty("avatar_color")
    private String avatarColor;

    @JsonProperty("is_verified")
    private boolean verified;

    private String category;

    private String content;

    /** Adjuntos multimedia (imágenes en V1). Lista vacía en posts de solo texto. */
    private List<NetworkingPostMediaDto> media;

    @JsonProperty("course_name")
    private String courseName;

    @JsonProperty("beacon_id")
    private String beaconId;

    @JsonProperty("beacon_title")
    private String beaconTitle;

    @JsonProperty("beacon_location")
    private String beaconLocation;

    @JsonProperty("beacon_category")
    private String beaconCategory;

    @JsonProperty("beacon_status")
    private String beaconStatus;

    @JsonProperty("parent_post_id")
    private String parentPostId;

    @JsonProperty("liked_by_me")
    private boolean likedByMe;

    @JsonProperty("liked_by_agent")
    private boolean likedByAgent;

    @JsonProperty("like_count")
    private int likeCount;

    @JsonProperty("can_delete")
    private boolean canDelete;

    @JsonProperty("created_at")
    private LocalDateTime createdAt;
}
