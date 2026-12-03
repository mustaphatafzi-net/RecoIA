package com.recoia.catalogservice.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Resume des notes d'un cours, envoye par interaction-service. */
public record RatingSummaryRequest(
        @NotNull @DecimalMin("0.0") @DecimalMax("5.0")
        Double averageRating,
        @NotNull @Min(0)
        Integer ratingCount
) {}
