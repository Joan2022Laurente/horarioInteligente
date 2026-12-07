package com.utp.horario.infrastructure.adapters;

import com.utp.horario.domain.model.aggregate.MarketplaceItem;
import com.utp.horario.domain.model.repositories.IMarketplaceRepository;
import com.utp.horario.infrastructure.entities.MarketplaceItemEntity;
import com.utp.horario.infrastructure.mappers.MarketplaceMapper;
import com.utp.horario.infrastructure.repositories.JPAMarketplaceRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class MarketplaceRepositoryAdapter implements IMarketplaceRepository {

    private final JPAMarketplaceRepository jpa;
    private final MarketplaceMapper mapper;

    public MarketplaceRepositoryAdapter(JPAMarketplaceRepository jpa, MarketplaceMapper mapper) {
        this.jpa = jpa;
        this.mapper = mapper;
    }

    @Override
    public MarketplaceItem save(MarketplaceItem item) {
        MarketplaceItemEntity entity = mapper.toEntity(item);
        return mapper.toDomain(jpa.save(entity));
    }

    @Override
    public Optional<MarketplaceItem> findById(String id) {
        return jpa.findById(id).map(mapper::toDomain);
    }

    @Override
    public MarketplaceItem update(MarketplaceItem item) {
        return save(item);
    }

    @Override
    public List<MarketplaceItem> list() {
        return jpa.findAllByOrderByCreatedAtDesc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<MarketplaceItem> listRecent(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 500));
        return jpa.findAll(PageRequest.of(0, safeLimit, Sort.by(Sort.Direction.DESC, "createdAt")))
                .stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    public Boolean delete(String id) {
        if (jpa.existsById(id)) {
            jpa.deleteById(id);
            return true;
        }
        return false;
    }

    @Override
    public List<MarketplaceItem> findByStudentCode(String studentCode) {
        if (studentCode == null || studentCode.isBlank()) return List.of();
        return jpa.findBySellerCodeIgnoreCase(studentCode.trim()).stream().map(mapper::toDomain).toList();
    }
}
