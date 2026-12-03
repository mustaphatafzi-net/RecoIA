package com.recoia.recommendationservice.ai;

import java.util.List;
import java.util.Map;

/**
 * La reponse de l'IA pour UN objectif professionnel.
 *
 * @param keywords les mots-cles que l'IA a compris dans l'objectif (ex. "securite", "reseau")
 * @param scores   pour chaque cours (id) : une note de 0 a 20 = a quel point le cours aide a atteindre l'objectif
 */
public record AiMatch(List<String> keywords, Map<Long, Integer> scores) {

    public static final int MAX_SCORE = 20;

    /** Note du cours sur 20 (0 si l'IA ne l'a pas note). */
    public int scoreOf(Long courseId) {
        return scores.getOrDefault(courseId, 0);
    }
}
