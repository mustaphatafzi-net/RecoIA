package com.recoia.interactionservice.service.impl;

import com.recoia.interactionservice.dto.CourseCountResponse;
import com.recoia.interactionservice.dto.CourseStatsResponse;
import com.recoia.interactionservice.dto.CourseViewResponse;
import com.recoia.interactionservice.dto.FavoriteResponse;
import com.recoia.interactionservice.dto.RatingRequest;
import com.recoia.interactionservice.dto.RatingResponse;
import com.recoia.interactionservice.mapper.InteractionMapper;
import com.recoia.interactionservice.model.CourseView;
import com.recoia.interactionservice.model.Favorite;
import com.recoia.interactionservice.model.Rating;
import com.recoia.interactionservice.repository.CourseViewRepository;
import com.recoia.interactionservice.repository.FavoriteRepository;
import com.recoia.interactionservice.repository.RatingRepository;
import com.recoia.interactionservice.service.InteractionService;
import com.recoia.interactionservice.service.RatingChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * ===== MEMO : CE QUE FAIT interaction-service (10 fonctionnalites) =====
 *
 * Idee : garder la trace de ce que les etudiants FONT avec les cours
 * (noter, mettre en favori, consulter) et en tirer des chiffres.
 * On ne garde que des NUMEROS (userId, courseId) : aucune verification
 * aupres des autres services.
 *
 * D'ou viennent les informations (le controller les lit) :
 *   userId   <- en-tete X-User-Id   (ecrit par la gateway a partir du token)
 *   courseId <- l'adresse           (@PathVariable)
 *   contenu  <- le corps JSON       (RatingRequest : score + comment)
 *
 * ---- LES 5 RECETTES ----
 *
 * A. TROUVER OU CREER (une seule ligne par etudiant et par cours)
 *    - rateCourse  : cherche la note ; si elle existe on la corrige
 *                    (score + comment), sinon on en cree une. -> RatingResponse
 *    - addFavorite : cherche le favori ; s'il existe on le renvoie tel quel
 *                    (pas de doublon), sinon on le cree.      -> FavoriteResponse
 *
 * B. TOUJOURS CREER (chaque ouverture compte)
 *    - recordView  : une nouvelle ligne a chaque consultation, sans chercher.
 *
 * C. LISTER "LES MIENS" (findByUserId -> mapper -> liste)
 *    - getMyRatings, getMyFavorites
 *    - getMyViews  : trie de la plus recente a la plus ancienne
 *
 * D. SUPPRIMER
 *    - removeFavorite : supprime la ligne (etudiant, cours) ; pas d'erreur
 *                       si elle n'existait pas. Reponse 204, sans corps.
 *
 * E. CALCULER (reserve ADMIN pour les classements, verifie dans le controller)
 *    - getCourseStats : 4 questions aux repositories (moyenne arrondie a
 *                       2 decimales, nb de notes, de favoris, de vues)
 *                       puis on assemble CourseStatsResponse.
 *                       Aucune note -> moyenne 0.0.
 *    - getTopViewed / getTopFavorited : classement des cours (group by +
 *                       count dans le repository). PageRequest.of(0, limit)
 *                       = les "limit" premiers (5 par defaut).
 *
 * ---- A SE RAPPELER ----
 *  - @Transactional        : methodes qui ECRIVENT (tout ou rien)
 *  - readOnly = true       : methodes qui LISENT seulement
 *  - Note / Favori         : uniques par (user_id, course_id) -> contrainte en base
 *  - Consultation          : PAS unique -> c'est ce qu'on compte pour les classements
 *  - Les dates (createdAt, updatedAt, viewedAt) sont remplies par l'entite
 *    (@PrePersist / @PreUpdate), jamais par le client ni par le service.
 *  - Le mapper recopie seulement entite -> DTO de reponse.
 *    CourseStatsResponse et CourseCountResponse n'en ont pas besoin.
 *
 * ---- POUR AJOUTER UNE FONCTIONNALITE ----
 *  entite -> repository -> DTO -> (mapper) -> methode ici + interface
 *  InteractionService -> route dans InteractionController.
 */
@Service
@RequiredArgsConstructor
public class InteractionServiceImpl implements InteractionService {

    private final RatingRepository ratingRepository;
    private final FavoriteRepository favoriteRepository;
    private final CourseViewRepository courseViewRepository;
    private final InteractionMapper mapper;
    private final ApplicationEventPublisher events;

    // ---------- notes ----------

    @Override
    @Transactional
    public RatingResponse rateCourse(Long userId, Long courseId, RatingRequest request) {
        // a-t-il deja note ce cours ? oui -> on corrige sa note, non -> on en cree une
        Rating rating = ratingRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseGet(() -> {
                    Rating created = new Rating();
                    created.setUserId(userId);
                    created.setCourseId(courseId);
                    return created;
                });
        rating.setScore(request.score());
        rating.setComment(request.comment());
        Rating saved = ratingRepository.save(rating);
        // RatingSyncService previendra catalog-service une fois la transaction validee
        events.publishEvent(new RatingChangedEvent(courseId));
        return mapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RatingResponse> getMyRatings(Long userId) {
        return ratingRepository.findByUserId(userId).stream().map(mapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RatingResponse> getCourseRatings(Long courseId) {
        return ratingRepository.findByCourseIdOrderByUpdatedAtDesc(courseId)
                .stream().map(mapper::toResponse).toList();
    }

    // ---------- favoris ----------

    @Override
    @Transactional
    public FavoriteResponse addFavorite(Long userId, Long courseId) {
        // si le cours est deja en favori, on renvoie l'existant (pas de doublon)
        Favorite favorite = favoriteRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseGet(() -> {
                    Favorite created = new Favorite();
                    created.setUserId(userId);
                    created.setCourseId(courseId);
                    return favoriteRepository.save(created);
                });
        return mapper.toResponse(favorite);
    }

    @Override
    @Transactional
    public void removeFavorite(Long userId, Long courseId) {
        favoriteRepository.deleteByUserIdAndCourseId(userId, courseId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FavoriteResponse> getMyFavorites(Long userId) {
        return favoriteRepository.findByUserId(userId).stream().map(mapper::toResponse).toList();
    }

    // ---------- consultations ----------

    @Override
    @Transactional
    public CourseViewResponse recordView(Long userId, Long courseId) {
        CourseView view = new CourseView();
        view.setUserId(userId);
        view.setCourseId(courseId);
        return mapper.toResponse(courseViewRepository.save(view));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseViewResponse> getMyViews(Long userId) {
        return courseViewRepository.findByUserIdOrderByViewedAtDesc(userId)
                .stream().map(mapper::toResponse).toList();
    }

    // ---------- statistiques ----------

    @Override
    @Transactional(readOnly = true)
    public CourseStatsResponse getCourseStats(Long courseId) {
        Double average = ratingRepository.averageScoreByCourseId(courseId);
        double rounded = average == null ? 0.0 : Math.round(average * 100.0) / 100.0;
        return new CourseStatsResponse(courseId, rounded,
                ratingRepository.countByCourseId(courseId),
                favoriteRepository.countByCourseId(courseId),
                courseViewRepository.countByCourseId(courseId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseCountResponse> getTopViewed(int limit) {
        return courseViewRepository.findTopViewed(PageRequest.of(0, limit));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseCountResponse> getTopFavorited(int limit) {
        return favoriteRepository.findTopFavorited(PageRequest.of(0, limit));
    }
}
