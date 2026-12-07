package com.utp.horario.interfaces.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarketplacePublishRequest {
    private String itemType;
    private String category;
    private String serviceType;
    private String condition;
    private Double numericPrice;
    private String unit;
    private String title;
    private String description;
    private String imageUrl;
    private String thumbnailUrl;
    private String location;
    private String courseName;
    private String contactMethod;
    private String tutorName;
    private String tutorCareer;
    private Integer tutorCycle;
}

