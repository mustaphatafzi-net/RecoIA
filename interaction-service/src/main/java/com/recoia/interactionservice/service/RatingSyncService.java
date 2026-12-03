package com.recoia.interactionservice.service;

import com.recoia.interactionservice.client.CatalogClient;
import com.recoia.interactionservice.dto.RatingSummary;
import com.recoia.interactionservice.repository.RatingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

/**
 * Garde a jour averageRating / ratingCount dans catalog-service.
 *
 * Les notes vivent ici (interaction-service), mais le catalogue les affiche :
 *  1. a chaque note, on envoie le nouveau resume du cours (apres le commit de la transaction) ;
 *  2. toutes les 2 minutes, on renvoie le resume de tous les cours (rattrapage si catalog-service
 *     etait arrete, et premiere synchronisation des donnees de test).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RatingSyncService {

    private final RatingRepository ratingRepository;
    private final CatalogClient catalogClient;

    // faux tant que l'application demarre : le seeder cree ~170 notes, inutile d'envoyer 170 requetes
    private volatile boolean ready = false;

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        ready = true;
    }

    // AFTER_COMMIT : la note est bien enregistree avant qu'on previenne le catalogue
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRatingChanged(RatingChangedEvent event) {
        if (!ready) return;
        Long courseId = event.courseId();
        Double average = ratingRepository.averageScoreByCourseId(courseId);
        long count = ratingRepository.countByCourseId(courseId);
        catalogClient.pushRatingSummary(courseId, new RatingSummary(courseId, average, count).roundedAverage(), count);
    }

    @Scheduled(initialDelay = 15_000, fixedDelay = 120_000)
    public void syncAll() {
        List<RatingSummary> summaries = ratingRepository.summarizeByCourse();
        int ok = 0;
        for (RatingSummary s : summaries) {
            if (catalogClient.pushRatingSummary(s.courseId(), s.roundedAverage(), s.count())) ok++;
        }
        log.info("Synchronisation des notes vers le catalogue : {}/{} cours", ok, summaries.size());
    }
}
