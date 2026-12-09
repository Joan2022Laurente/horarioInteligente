package com.utp.horario.interfaces.rest;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * El saludo de WhatsApp del Marketplace usa solo el primer nombre normalizado
 * ("Hola Joan, …"), nunca el nombre legal completo en mayúsculas del registro.
 */
class MarketplaceGreetingTest {

    @Test
    void greetingUsesOnlyFirstNameInEditorialCase() {
        assertEquals("Joan", MarketplaceController.greetingFirstName("JOAN JOAQUIN CALLAÑAUPA LAURENTE"));
        assertEquals("Jhade", MarketplaceController.greetingFirstName("  JHADE MADALEINE AQUINO FENCO "));
        assertEquals("Marco", MarketplaceController.greetingFirstName("marco aurelio minaya"));
        assertEquals("Ana", MarketplaceController.greetingFirstName("ANA"));
    }

    @Test
    void greetingIsNullWhenThereIsNoName() {
        assertNull(MarketplaceController.greetingFirstName(null));
        assertNull(MarketplaceController.greetingFirstName("   "));
    }
}
