package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.NetworkingPostEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JPANetworkingPostRepository extends JpaRepository<NetworkingPostEntity, String> {

    List<NetworkingPostEntity> findAllByOrderByCreatedAtDesc();

    long countByAuthorCode(String authorCode);
}
