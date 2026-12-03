package com.recoia.catalogservice.service;

import com.recoia.catalogservice.dto.ImportReport;
import com.recoia.catalogservice.model.Category;
import com.recoia.catalogservice.model.Course;
import com.recoia.catalogservice.model.CourseSkill;
import com.recoia.catalogservice.model.Skill;
import com.recoia.catalogservice.model.enums.CourseFormat;
import com.recoia.catalogservice.model.enums.CourseLevel;
import com.recoia.catalogservice.model.enums.CourseSkillType;
import com.recoia.catalogservice.repository.CategoryRepository;
import com.recoia.catalogservice.repository.CourseRepository;
import com.recoia.catalogservice.repository.CourseSkillRepository;
import com.recoia.catalogservice.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

/**
 * Import d'un catalogue complet a partir d'un fichier (CSV ou JSON).
 *
 * Pour chaque ligne :
 *  - le titre est obligatoire ;
 *  - un cours qui a deja ce titre est MIS A JOUR (pas de doublon), sinon il est CREE ;
 *  - la categorie et les competences sont creees si elles n'existent pas encore ;
 *  - une ligne invalide est refusee (avec la raison) mais n'empeche pas d'importer les autres.
 * Chaque ligne a sa propre transaction : une ligne en erreur ne laisse rien a moitie enregistre.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CourseImportService {

    private final CatalogFileParser parser;
    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final SkillRepository skillRepository;
    private final CourseSkillRepository courseSkillRepository;
    private final TransactionTemplate transaction;

    public ImportReport importFile(MultipartFile file) {
        List<CatalogFileParser.Row> rows = parser.parse(file);   // fichier illisible => 400 pour tout le fichier

        int created = 0, updated = 0;
        List<ImportReport.LineError> errors = new ArrayList<>();
        for (CatalogFileParser.Row row : rows) {
            try {
                boolean isNew = Boolean.TRUE.equals(transaction.execute(status -> importRow(row)));
                if (isNew) created++; else updated++;
            } catch (IllegalArgumentException e) {
                errors.add(new ImportReport.LineError(row.line(), row.get("title"), e.getMessage()));
            } catch (RuntimeException e) {
                // erreur imprevue (ex. valeur trop longue pour la base) : la ligne est annulee, on continue
                log.warn("Import ligne {} : {}", row.line(), e.getMessage());
                errors.add(new ImportReport.LineError(row.line(), row.get("title"), "Enregistrement impossible"));
            }
        }
        log.info("Import du catalogue : {} lignes, {} crees, {} mis a jour, {} erreurs",
                rows.size(), created, updated, errors.size());
        return new ImportReport(rows.size(), created, updated, errors);
    }

    /** Enregistre une ligne. Renvoie true si le cours est nouveau, false s'il a ete mis a jour. */
    private boolean importRow(CatalogFileParser.Row row) {
        String title = row.get("title");
        if (title == null) {
            throw new IllegalArgumentException("Le titre est obligatoire");
        }
        // on lit et verifie TOUT avant d'ecrire quoi que ce soit
        CourseLevel level = parseLevel(row.get("level"));
        CourseFormat format = parseFormat(row.get("format"));
        Integer duration = parseDuration(row.get("durationHours"));
        List<String> prerequisites = splitList(row.get("prerequisites"));
        List<String> outcomes = splitList(row.get("learningOutcomes"));

        Optional<Course> existing = courseRepository.findFirstByTitleIgnoreCase(title);
        Course course = existing.orElseGet(Course::new);
        course.setTitle(title);
        // pour une mise a jour, une case vide ne remplace pas la valeur deja presente
        if (row.get("description") != null) course.setDescription(row.get("description"));
        if (row.get("imageUrl") != null) course.setImageUrl(row.get("imageUrl"));
        if (level != null) course.setLevel(level);
        if (duration != null) course.setDurationHours(duration);
        if (row.get("provider") != null) course.setProvider(row.get("provider"));
        if (format != null) course.setFormat(format);
        if (row.get("language") != null) course.setLanguage(row.get("language"));
        if (row.get("category") != null) course.setCategory(findOrCreateCategory(row.get("category")));
        course = courseRepository.save(course);

        // competences : si le fichier en donne, elles remplacent les anciennes
        if (row.get("prerequisites") != null || row.get("learningOutcomes") != null) {
            if (existing.isPresent()) {
                courseSkillRepository.deleteByCourseId(course.getId());
            }
            for (String name : prerequisites) link(course, name, CourseSkillType.PREREQUISITE);
            for (String name : outcomes) link(course, name, CourseSkillType.LEARNING_OUTCOME);
        }
        return existing.isEmpty();
    }

    private void link(Course course, String skillName, CourseSkillType type) {
        Skill skill = skillRepository.findFirstByNameIgnoreCase(skillName).orElseGet(() -> {
            Skill s = new Skill();
            s.setName(skillName);
            return skillRepository.save(s);
        });
        if (!courseSkillRepository.existsByCourseIdAndSkillIdAndType(course.getId(), skill.getId(), type)) {
            CourseSkill link = new CourseSkill();
            link.setCourse(course);
            link.setSkill(skill);
            link.setType(type);
            courseSkillRepository.save(link);
        }
    }

    private Category findOrCreateCategory(String name) {
        return categoryRepository.findFirstByNameIgnoreCase(name).orElseGet(() -> {
            Category c = new Category();
            c.setName(name);
            return categoryRepository.save(c);
        });
    }

    // ---------- conversions (francais ou anglais acceptes) ----------

    static CourseLevel parseLevel(String value) {
        if (value == null) return null;
        return switch (CatalogFileParser.normalize(value)) {
            case "debutant", "beginner", "b" -> CourseLevel.BEGINNER;
            case "intermediaire", "intermediate", "i" -> CourseLevel.INTERMEDIATE;
            case "avance", "advanced", "a" -> CourseLevel.ADVANCED;
            default -> throw new IllegalArgumentException(
                    "Niveau inconnu « " + value + " » (attendu : debutant, intermediaire ou avance)");
        };
    }

    static CourseFormat parseFormat(String value) {
        if (value == null) return null;
        return switch (CatalogFileParser.normalize(value)) {
            case "enligne", "online", "distanciel" -> CourseFormat.ONLINE;
            case "presentiel", "onsite", "surplace" -> CourseFormat.ONSITE;
            case "hybride", "hybrid" -> CourseFormat.HYBRID;
            default -> throw new IllegalArgumentException(
                    "Format inconnu « " + value + " » (attendu : en ligne, presentiel ou hybride)");
        };
    }

    static Integer parseDuration(String value) {
        if (value == null) return null;
        try {
            int hours = (int) Math.round(Double.parseDouble(value.replace(',', '.')));
            if (hours <= 0) throw new NumberFormatException();
            return hours;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Duree invalide « " + value + " » (nombre d'heures positif attendu)");
        }
    }

    /** "Python | SQL|python" -> [Python, SQL] (sans doublon, sans case vide). */
    static List<String> splitList(String value) {
        if (value == null) return List.of();
        Map<String, String> unique = new LinkedHashMap<>();
        for (String part : value.split("\\|")) {
            String name = part.trim();
            if (!name.isEmpty()) unique.putIfAbsent(name.toLowerCase(), name);
        }
        return List.copyOf(unique.values());
    }
}
