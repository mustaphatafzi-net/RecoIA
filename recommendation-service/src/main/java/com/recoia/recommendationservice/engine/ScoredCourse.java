package com.recoia.recommendationservice.engine;

import com.recoia.recommendationservice.client.dto.CourseData;

/**
 * Un cours avec son score (0 a 100), la phrase qui explique pourquoi,
 * et la note de l'IA sur 20 (null si le calcul s'est fait sans IA).
 */
public record ScoredCourse(CourseData course, double score, String reason, Integer aiScore) {
}
