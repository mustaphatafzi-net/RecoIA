package com.recoia.catalogservice.repository;

import com.recoia.catalogservice.model.Skill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SkillRepository extends JpaRepository<Skill, Long> {

    // utilise par l'import : retrouver une competence par son nom
    Optional<Skill> findFirstByNameIgnoreCase(String name);
}