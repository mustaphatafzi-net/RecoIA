package com.recoia.catalogservice.service;

import com.recoia.catalogservice.dto.CourseRequest;
import com.recoia.catalogservice.dto.CourseResponse;
import com.recoia.catalogservice.model.enums.CourseLevel;

import java.util.List;

public interface CourseService {

    List<CourseResponse> findAll(String keyword);

    // recherche multicritere (utilisee par GraphQL) : chaque filtre est optionnel
    List<CourseResponse> search(String keyword, CourseLevel level, Long categoryId);

    CourseResponse findById(Long id);

    CourseResponse create(CourseRequest request);

    CourseResponse update(Long id, CourseRequest request);

    void delete(Long id);

    // appele par interaction-service : la moyenne et le nombre de notes sont calcules la-bas
    void updateRatingSummary(Long id, Double averageRating, Integer ratingCount);
}