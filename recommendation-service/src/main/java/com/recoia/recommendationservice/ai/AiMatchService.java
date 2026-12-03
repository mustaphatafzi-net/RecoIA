package com.recoia.recommendationservice.ai;

import com.recoia.recommendationservice.client.CatalogSnapshot;
import com.recoia.recommendationservice.client.dto.CourseData;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Le "chef" de l'IA : il decide QUAND appeler Gemini.
 *
 *  - pas d'objectif ecrit           -> pas d'IA
 *  - objectif deja demande          -> on reprend la reponse en memoire (pas de nouvel appel)
 *  - Gemini a echoue il y a < 20 s  -> on n'insiste pas (plan B direct)
 *  - sinon                          -> 1 appel a Gemini, puis on garde la reponse en memoire
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiMatchService {

    private static final int MAX_GOAL_LENGTH = 300;
    private static final long RETRY_AFTER_MILLIS = 20_000;

    private final GeminiClient gemini;

    // memoire : "objectif + version du catalogue" -> reponse de l'IA
    private final Map<String, AiMatch> cache = new ConcurrentHashMap<>();
    private volatile long lastFailureAt;

    @PostConstruct
    void logMode() {
        if (gemini.isConfigured()) {
            log.info("IA : Gemini active");
        } else {
            log.info("IA : pas de cle GEMINI_API_KEY, recommandations calculees sans IA (plan B)");
        }
    }

    public Optional<AiMatch> match(String goal, CatalogSnapshot catalog) {
        if (goal == null || goal.isBlank() || !gemini.isConfigured() || catalog.courses().isEmpty()) {
            return Optional.empty();
        }
        String cleanGoal = goal.trim();
        if (cleanGoal.length() > MAX_GOAL_LENGTH) {
            cleanGoal = cleanGoal.substring(0, MAX_GOAL_LENGTH);
        }

        // si le catalogue change (cours ajoute, renomme...), la cle change => nouvel appel
        String key = cleanGoal.toLowerCase() + "#" + catalogVersion(catalog);
        AiMatch known = cache.get(key);
        if (known != null) {
            return Optional.of(known);
        }
        if (System.currentTimeMillis() - lastFailureAt < RETRY_AFTER_MILLIS) {
            return Optional.empty();
        }

        Optional<AiMatch> result = gemini.match(cleanGoal, catalog.courses().values(), catalog.skillsByCourse());
        if (result.isPresent()) {
            cache.put(key, result.get());
            log.info("IA : objectif \"{}\" -> mots-cles {}", cleanGoal, result.get().keywords());
        } else {
            lastFailureAt = System.currentTimeMillis();
        }
        return result;
    }

    // une "empreinte" du catalogue : change des qu'un cours est ajoute, supprime ou renomme
    private int catalogVersion(CatalogSnapshot catalog) {
        return catalog.courses().values().stream()
                .sorted(Comparator.comparing(CourseData::id))
                .map(c -> c.id() + ":" + c.title() + ":" + c.categoryId() + ":" + c.active())
                .toList()
                .hashCode();
    }
}
