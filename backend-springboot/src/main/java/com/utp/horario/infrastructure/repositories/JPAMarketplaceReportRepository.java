package com.utp.horario.infrastructure.repositories;

import com.utp.horario.infrastructure.entities.MarketplaceReportEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JPAMarketplaceReportRepository extends JpaRepository<MarketplaceReportEntity, String> {

    List<MarketplaceReportEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
