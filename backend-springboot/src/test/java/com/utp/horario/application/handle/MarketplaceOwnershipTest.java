package com.utp.horario.application.handle;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.assembler.MarketplaceAssembler;
import com.utp.horario.application.dtos.MarketplaceDto;
import com.utp.horario.domain.model.aggregate.MarketplaceItem;
import com.utp.horario.domain.model.repositories.IMarketplaceRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MarketplaceOwnershipTest {

    private final IMarketplaceRepository repository = mock(IMarketplaceRepository.class);
    private final PublishMarketplaceCommandHandler handler =
            new PublishMarketplaceCommandHandler(repository, new MarketplaceAssembler());

    @Test
    void updateStatusRejectsStudentsWhoAreNotTheSeller() {
        MarketplaceItem item = itemOwnedBy("U23307609", "SERVICE");
        when(repository.findById("mkt-1")).thenReturn(Optional.of(item));

        assertThrows(AccessDeniedException.class,
                () -> handler.updateStatus("mkt-1", "PAUSED", "U23238787"));
        verify(repository, never()).save(any(MarketplaceItem.class));
    }

    @Test
    void deleteRejectsStudentsWhoAreNotTheSeller() {
        MarketplaceItem item = itemOwnedBy("U23307609", "PRODUCT");
        when(repository.findById("mkt-1")).thenReturn(Optional.of(item));

        assertThrows(AccessDeniedException.class, () -> handler.delete("mkt-1", "U23238787"));
        verify(repository, never()).delete("mkt-1");
    }

    @Test
    void updateStatusAllowsTheRealSeller() {
        MarketplaceItem item = itemOwnedBy("U23307609", "SERVICE");
        when(repository.findById("mkt-1")).thenReturn(Optional.of(item));
        when(repository.save(any(MarketplaceItem.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var updated = handler.updateStatus("mkt-1", "PAUSED", "U23307609");

        assertEquals("PAUSED", updated.orElseThrow().getStatus());
    }

    @Test
    void soldProductCanBeRevertedToAvailableByItsSeller() {
        MarketplaceItem item = itemOwnedBy("U23307609", "PRODUCT");
        item.setStatus("SOLD");
        when(repository.findById("mkt-1")).thenReturn(Optional.of(item));
        when(repository.save(any(MarketplaceItem.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var updated = handler.updateStatus("mkt-1", "AVAILABLE", "U23307609");

        assertEquals("AVAILABLE", updated.orElseThrow().getStatus());
    }

    @Test
    void dtoSerializesIsMineForTheFrontendContract() throws Exception {
        MarketplaceDto dto = MarketplaceDto.builder().id("mkt-1").mine(true).build();

        String json = new ObjectMapper().writeValueAsString(dto);

        assertTrue(json.contains("\"isMine\":true"));
    }

    private MarketplaceItem itemOwnedBy(String sellerCode, String itemType) {
        return MarketplaceItem.builder()
                .id("mkt-1")
                .itemType(itemType)
                .category("TECH_GADGETS")
                .title("Calculadora")
                .sellerCode(sellerCode)
                .status("AVAILABLE")
                .build();
    }
}
