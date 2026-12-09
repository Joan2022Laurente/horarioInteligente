package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "networking_posts", indexes = {
        @Index(name = "idx_net_post_author", columnList = "author_code"),
        @Index(name = "idx_net_post_category", columnList = "category"),
        @Index(name = "idx_net_post_parent", columnList = "parent_post_id"),
        @Index(name = "idx_net_post_created", columnList = "created_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NetworkingPostEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "author_code", length = 32, nullable = false)
    private String authorCode;

    @Column(name = "actor_type", length = 16)
    private String actorType;

    @Column(name = "parent_post_id", length = 36)
    private String parentPostId;

    @Column(length = 32, nullable = false)
    private String category;

    @Column(length = 500, nullable = false)
    private String content;

    @Column(name = "course_name", length = 128)
    private String courseName;

    @Column(name = "beacon_id", length = 64)
    private String beaconId;

    @Column(name = "liked_by_codes", columnDefinition = "TEXT")
    private String likedByCodes;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
