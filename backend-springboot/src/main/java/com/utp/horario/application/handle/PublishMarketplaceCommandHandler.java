package com.utp.horario.application.handle;

import com.utp.horario.application.assembler.MarketplaceAssembler;
import com.utp.horario.application.command.PublishMarketplaceCommand;
import com.utp.horario.application.dtos.MarketplaceDto;
import com.utp.horario.domain.model.aggregate.MarketplaceItem;
import com.utp.horario.domain.model.repositories.IMarketplaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PublishMarketplaceCommandHandler {

    private final IMarketplaceRepository repository;
    private final MarketplaceAssembler assembler;

    public MarketplaceDto handle(PublishMarketplaceCommand command) {
        MarketplaceItem item = assembler.toDomain(command);
        MarketplaceItem saved = repository.save(item);
        return assembler.toDto(saved);
    }

    public List<MarketplaceDto> search(String q, String type, String category, String status, String course, int limit) {
        String cleanQ = (q != null) ? q.trim().toLowerCase() : null;
        String cleanType = (type != null && !type.isBlank() && !type.equalsIgnoreCase("ALL")) ? type.trim().toUpperCase() : null;
        String cleanCategory = (category != null && !category.isBlank() && !category.equalsIgnoreCase("ALL")) ? category.trim().toUpperCase() : null;
        String cleanStatus = (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) ? status.trim().toUpperCase() : null;
        String cleanCourse = (course != null && !course.isBlank() && !course.equalsIgnoreCase("ALL")) ? course.trim().toLowerCase() : null;
        int safeLimit = Math.max(1, Math.min(limit, 100));
        int scanLimit = Math.min(500, Math.max(100, safeLimit * 4));

        return repository.listRecent(scanLimit).stream()
                .filter(item -> {
                    if (cleanType != null && (item.getItemType() == null || !item.getItemType().equalsIgnoreCase(cleanType))) {
                        return false;
                    }
                    if (cleanCategory != null && (item.getCategory() == null || !item.getCategory().equalsIgnoreCase(cleanCategory))) {
                        return false;
                    }
                    if (cleanStatus != null) {
                        String st = item.getStatus() != null ? item.getStatus().toUpperCase() : null;
                        if (st == null || !st.equals(cleanStatus)) return false;
                    }
                    if (cleanCourse != null) {
                        String courseName = (item.getCourseName() != null) ? item.getCourseName().toLowerCase() : "";
                        String title = (item.getTitle() != null) ? item.getTitle().toLowerCase() : "";
                        String desc = (item.getDescription() != null) ? item.getDescription().toLowerCase() : "";
                        if (!courseName.contains(cleanCourse) && !title.contains(cleanCourse) && !desc.contains(cleanCourse)) {
                            return false;
                        }
                    }
                    if (cleanQ != null && !cleanQ.isEmpty()) {
                        String title = (item.getTitle() != null) ? item.getTitle().toLowerCase() : "";
                        String desc = (item.getDescription() != null) ? item.getDescription().toLowerCase() : "";
                        String tutor = (item.getTutorName() != null) ? item.getTutorName().toLowerCase() : "";
                        String loc = (item.getLocation() != null) ? item.getLocation().toLowerCase() : "";
                        return title.contains(cleanQ) || desc.contains(cleanQ) || tutor.contains(cleanQ) || loc.contains(cleanQ);
                    }
                    return true;
                })
                .limit(safeLimit)
                .map(assembler::toDto)
                .toList();
    }

    public List<MarketplaceDto> findByStudentCode(String studentCode) {
        if (studentCode == null || studentCode.isBlank()) {
            return List.of();
        }
        return repository.findByStudentCode(studentCode.trim().toUpperCase()).stream()
                .map(assembler::toDto)
                .toList();
    }

    public Optional<MarketplaceDto> updateStatus(String id, String newStatus, String studentCode) {
        Optional<MarketplaceItem> opt = repository.findById(id);
        if (opt.isEmpty()) return Optional.empty();

        MarketplaceItem item = opt.get();
        requireOwner(item, studentCode, "cambiar el estado");
        item.changeStatus(newStatus);
        MarketplaceItem updated = repository.save(item);
        return Optional.of(assembler.toDto(updated));
    }

    public Optional<MarketplaceDto> findById(String id) {
        return repository.findById(id).map(assembler::toDto);
    }

    public boolean delete(String id, String studentCode) {
        Optional<MarketplaceItem> opt = repository.findById(id);
        if (opt.isEmpty()) return false;

        MarketplaceItem item = opt.get();
        requireOwner(item, studentCode, "eliminar");
        return repository.delete(id);
    }

    private void requireOwner(MarketplaceItem item, String studentCode, String action) {
        String owner = item.getSellerCode();
        String me = studentCode == null ? null : studentCode.trim();
        if (owner == null || owner.isBlank() || me == null || me.isBlank() || !owner.equalsIgnoreCase(me)) {
            throw new AccessDeniedException("Solo el estudiante propietario puede " + action + " la publicación.");
        }
    }
}
