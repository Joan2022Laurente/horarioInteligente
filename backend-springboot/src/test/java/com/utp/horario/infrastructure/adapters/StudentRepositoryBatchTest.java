package com.utp.horario.infrastructure.adapters;

import com.utp.horario.infrastructure.entities.StudentEntity;
import com.utp.horario.infrastructure.mappers.StudentMapper;
import com.utp.horario.infrastructure.repositories.JPAStudentRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudentRepositoryBatchTest {

    private final JPAStudentRepository jpa = mock(JPAStudentRepository.class);
    private final StudentRepositoryAdapter adapter = new StudentRepositoryAdapter(jpa, new StudentMapper());

    @Test
    void resolvesSellerProfilesInOneBatchQuery() {
        Set<String> codes = Set.of("U23307609", "U23238787");
        when(jpa.findByStudentCodeIn(codes)).thenReturn(List.of(
                StudentEntity.builder().id("usr-1").studentCode("U23307609").fullName("Joan").build(),
                StudentEntity.builder().id("usr-2").studentCode("U23238787").fullName("Jhade").build()
        ));

        var result = adapter.findByStudentCodeIn(codes);

        assertEquals(2, result.size());
        verify(jpa).findByStudentCodeIn(codes);
    }

    @Test
    void emptyCodeSetDoesNotTouchTheDatabase() {
        assertTrue(adapter.findByStudentCodeIn(Set.of()).isEmpty());
        verify(jpa, never()).findByStudentCodeIn(Set.of());
    }
}
