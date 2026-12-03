package com.recoia.interactionservice.repository;

import com.recoia.interactionservice.dto.RatingSummary;
import com.recoia.interactionservice.model.Rating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RatingRepository extends JpaRepository<Rating, Long> {

    Optional<Rating> findByUserIdAndCourseId(Long userId, Long courseId);

    List<Rating> findByUserId(Long userId);

    // tous les avis d'un cours, le plus recent en premier
    List<Rating> findByCourseIdOrderByUpdatedAtDesc(Long courseId);

    long countByCourseId(Long courseId);

    // null s'il n'y a aucune note pour ce cours

    // @Query("select  <QUOI>  from  <Classe> <surnom>  where  <CONDITION>")
    // <TypeDuRésultat> nomDeLaMéthode(@Param("trou") <Type> paramètre);

    @Query("select avg(r.score) from Rating r where r.courseId = :courseId")
    Double averageScoreByCourseId(@Param("courseId") Long courseId);

    // une ligne par cours note : (courseId, moyenne, nombre de notes)
    @Query("select new com.recoia.interactionservice.dto.RatingSummary(r.courseId, avg(r.score), count(r)) "
            + "from Rating r group by r.courseId")
    List<RatingSummary> summarizeByCourse();
}
