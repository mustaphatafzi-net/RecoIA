package com.recoia.catalogservice.controller;

import com.recoia.catalogservice.dto.CourseResponse;
import com.recoia.catalogservice.exception.ResourceNotFoundException;
import com.recoia.catalogservice.model.enums.CourseLevel;
import com.recoia.catalogservice.service.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

import java.util.List;

/**
 * Version GraphQL du catalogue (POST /graphql, schema dans resources/graphql/schema.graphqls).
 * Le client choisit lui-meme les champs qu'il veut recevoir.
 * Le nom de chaque methode = le nom de la requete dans le schema.
 */
@Controller   // pas @RestController : GraphQL fabrique la reponse lui-meme
@RequiredArgsConstructor
public class CourseGraphQlController {

    private final CourseService courseService;

    // query { courses(keyword: "python", level: BEGINNER) { id title } }
    @QueryMapping
    public List<CourseResponse> courses(@Argument String keyword,
                                        @Argument CourseLevel level,
                                        @Argument Long categoryId) {
        return courseService.search(keyword, level, categoryId);
    }

    // query { course(id: 1) { title description } }  -> null si le cours n'existe pas
    @QueryMapping
    public CourseResponse course(@Argument Long id) {
        try {
            return courseService.findById(id);
        } catch (ResourceNotFoundException e) {
            return null;
        }
    }
}
