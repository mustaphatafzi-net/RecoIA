package com.recoia.interactionservice.service;

/** Publie quand un etudiant note (ou re-note) un cours. */
public record RatingChangedEvent(Long courseId) {
}
