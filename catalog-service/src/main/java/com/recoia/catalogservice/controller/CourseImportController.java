package com.recoia.catalogservice.controller;

import com.recoia.catalogservice.dto.ImportReport;
import com.recoia.catalogservice.service.CourseImportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Import d'un catalogue complet depuis un fichier CSV ou JSON.
 *  POST /courses/import  (multipart, champ "file")
 * Reserve a l'ADMIN : la gateway refuse toute ecriture sur /api/catalog/** aux etudiants.
 */
@RestController
@RequestMapping("/courses")
@RequiredArgsConstructor
public class CourseImportController {

    private final CourseImportService importService;

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImportReport importCatalog(@RequestParam("file") MultipartFile file) {
        return importService.importFile(file);
    }
}
