package com.recoia.catalogservice.controller;

import com.recoia.catalogservice.dto.RatingSummaryRequest;
import com.recoia.catalogservice.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/**
 * Routes appelees UNIQUEMENT par les autres microservices (via Eureka, sans passer par la gateway).
 * La gateway refuse tout ce qui commence par /api/catalog/internal/.
 */
@RestController
@RequestMapping("/internal/courses")
@RequiredArgsConstructor
public class InternalCourseController {

    private final CourseService courseService;

    // PUT /internal/courses/5/rating  { "averageRating": 4.2, "ratingCount": 12 }
    @PutMapping("/{id}/rating")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateRating(@PathVariable Long id, @Valid @RequestBody RatingSummaryRequest request) {
        courseService.updateRatingSummary(id, request.averageRating(), request.ratingCount());
    }
}
