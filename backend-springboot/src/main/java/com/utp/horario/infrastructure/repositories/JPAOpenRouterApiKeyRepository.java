package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.OpenRouterApiKeyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JPAOpenRouterApiKeyRepository extends JpaRepository<OpenRouterApiKeyEntity, String> {

    List<OpenRouterApiKeyEntity> findAllByOrderByPriorityOrderAscCreatedAtAsc();

    Optional<OpenRouterApiKeyEntity> findByKeyHash(String keyHash);
}
