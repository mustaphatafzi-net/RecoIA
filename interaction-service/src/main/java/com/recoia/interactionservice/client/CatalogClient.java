package com.recoia.interactionservice.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;

/**
 * Envoie a catalog-service la moyenne et le nombre de notes d'un cours.
 * L'adresse de catalog-service est demandee a Eureka (pas d'URL en dur).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CatalogClient {

    private final DiscoveryClient discoveryClient;
    private final RestClient restClient = RestClient.create();

    /** @return true si catalog-service a bien recu le resume */
    public boolean pushRatingSummary(Long courseId, double averageRating, long ratingCount) {
        List<ServiceInstance> instances = discoveryClient.getInstances("catalog-service");
        if (instances.isEmpty()) {
            log.warn("catalog-service absent d'Eureka : notes du cours {} non synchronisees", courseId);
            return false;
        }
        try {
            restClient.put()
                    .uri(instances.get(0).getUri() + "/internal/courses/{id}/rating", courseId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("averageRating", averageRating, "ratingCount", ratingCount))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (RestClientException e) {
            // un cours supprime du catalogue renvoie 404 : ce n'est pas grave
            log.warn("Synchronisation des notes du cours {} impossible : {}", courseId, e.getMessage());
            return false;
        }
    }
}
