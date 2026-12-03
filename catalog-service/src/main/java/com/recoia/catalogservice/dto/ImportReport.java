package com.recoia.catalogservice.dto;

import java.util.List;

/**
 * Le compte rendu d'un import de catalogue, renvoye a l'administrateur.
 *
 * @param total   nombre de lignes lues dans le fichier
 * @param created cours nouveaux
 * @param updated cours deja presents (meme titre) mis a jour
 * @param errors  lignes refusees, avec la raison
 */
public record ImportReport(int total, int created, int updated, List<LineError> errors) {

    /** Une ligne refusee : son numero dans le fichier, le titre lu, et pourquoi. */
    public record LineError(int line, String title, String message) {
    }
}
