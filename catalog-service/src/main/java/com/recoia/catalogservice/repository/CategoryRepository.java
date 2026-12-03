package com.recoia.catalogservice.repository;

import com.recoia.catalogservice.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    // utilise par l'import : retrouver une categorie par son nom (sans tenir compte des majuscules)
    Optional<Category> findFirstByNameIgnoreCase(String name);
}