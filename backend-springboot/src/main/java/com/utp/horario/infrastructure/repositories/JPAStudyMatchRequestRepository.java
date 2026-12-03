package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.StudyMatchRequestEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JPAStudyMatchRequestRepository extends JpaRepository<StudyMatchRequestEntity, String> {

    Optional<StudyMatchRequestEntity> findByRequesterCodeAndTargetCode(String requesterCode, String targetCode);

    List<StudyMatchRequestEntity> findByRequesterCodeOrTargetCodeOrderByCreatedAtDesc(String requesterCode, String targetCode);

    List<StudyMatchRequestEntity> findByTargetCodeAndStatusOrderByCreatedAtDesc(String targetCode, String status);
}
