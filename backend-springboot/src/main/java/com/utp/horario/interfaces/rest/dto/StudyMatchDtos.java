package com.utp.horario.interfaces.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public final class StudyMatchDtos {

    private StudyMatchDtos() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RequestMatchBody {
        private String targetCode;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RespondMatchBody {
        private String action; // ACCEPT | REJECT
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class StudyMatchItemDto {
        private String id;
        private String requesterCode;
        private String targetCode;
        private String status;
        private LocalDateTime createdAt;
        private LocalDateTime respondedAt;
        private StudentNetworkingProfileDto peer;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudyMatchOverviewDto {
        private List<StudyMatchItemDto> received;
        private List<StudyMatchItemDto> sent;
        private List<String> acceptedCodes;
    }
}
