package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.NetworkingPostMediaEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface JPANetworkingPostMediaRepository extends JpaRepository<NetworkingPostMediaEntity, String> {

    /** Media READY de varios posts en una sola consulta (batch del feed, sin N+1). */
    List<NetworkingPostMediaEntity> findByPostIdInAndStatusOrderByPostIdAscSortOrderAscCreatedAtAsc(
            Collection<String> postIds, String status);

    List<NetworkingPostMediaEntity> findByPostId(String postId);

    long countByOwnerCodeAndStatus(String ownerCode, String status);

    long countByOwnerCodeAndCreatedAtAfter(String ownerCode, LocalDateTime after);

    List<NetworkingPostMediaEntity> findByStatusAndCreatedAtBefore(String status, LocalDateTime before);
}
