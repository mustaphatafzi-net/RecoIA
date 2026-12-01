package com.recoia.catalogservice.dto;

import com.recoia.catalogservice.model.enums.CourseFormat;
import com.recoia.catalogservice.model.enums.CourseLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record CourseRequest(
        @NotBlank(message = "Le titre est obligatoire")
        String title,
        String description,
        String imageUrl,
        CourseLevel level,
        @Positive(message = "La duree doit etre positive")
        Integer durationHours,
        String provider,
        CourseFormat format,
        String language,
        Long categoryId   // seulement l'id, pas l'objet Category
) {}