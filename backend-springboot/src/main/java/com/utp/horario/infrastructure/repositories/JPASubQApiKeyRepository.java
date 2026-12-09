package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.SubQApiKeyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JPASubQApiKeyRepository extends JpaRepository<SubQApiKeyEntity, String> {

    List<SubQApiKeyEntity> findAllByOrderByPriorityOrderAscCreatedAtAsc();

    Optional<SubQApiKeyEntity> findByKeyHash(String keyHash);
}
