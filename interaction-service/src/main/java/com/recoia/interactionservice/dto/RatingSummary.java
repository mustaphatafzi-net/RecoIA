package com.recoia.interactionservice.dto;

/** Moyenne et nombre de notes d'un cours (resultat d'un "group by courseId"). */
public record RatingSummary(Long courseId, Double average, Long count) {

    public double roundedAverage() {
        return average == null ? 0.0 : Math.round(average * 100.0) / 100.0;
    }
}
