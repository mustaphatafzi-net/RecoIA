package com.recoia.catalogservice.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.*;

/**
 * Lit un fichier de catalogue (CSV ou JSON) et le transforme en lignes "champ -> valeur".
 *
 * Les noms de colonnes sont acceptes en francais ou en anglais, avec ou sans accents :
 *   titre/title, description, image/imageUrl, niveau/level, duree/durationHours, organisme/provider,
 *   format, langue/language, categorie/category, prerequis/prerequisites, competences/learningOutcomes.
 * Plusieurs competences dans une meme case sont separees par |  (ex. "Python|SQL").
 */
@Component
@RequiredArgsConstructor
public class CatalogFileParser {

    public static final int MAX_ROWS = 1000;

    /** Une ligne du fichier : son numero (pour les messages d'erreur) et ses valeurs. */
    public record Row(int line, Map<String, String> values) {
        public String get(String field) {
            String v = values.get(field);
            return v == null || v.isBlank() ? null : v.trim();
        }
    }

    // nom de colonne (normalise) -> nom du champ
    private static final Map<String, String> ALIASES = Map.ofEntries(
            Map.entry("titre", "title"), Map.entry("title", "title"),
            Map.entry("description", "description"),
            Map.entry("image", "imageUrl"), Map.entry("imageurl", "imageUrl"),
            Map.entry("niveau", "level"), Map.entry("level", "level"),
            Map.entry("duree", "durationHours"), Map.entry("dureeheures", "durationHours"),
            Map.entry("durationhours", "durationHours"), Map.entry("duration", "durationHours"),
            Map.entry("organisme", "provider"), Map.entry("provider", "provider"),
            Map.entry("format", "format"),
            Map.entry("langue", "language"), Map.entry("language", "language"),
            Map.entry("categorie", "category"), Map.entry("category", "category"),
            Map.entry("prerequis", "prerequisites"), Map.entry("prerequisites", "prerequisites"),
            Map.entry("competences", "learningOutcomes"), Map.entry("competencesacquises", "learningOutcomes"),
            Map.entry("learningoutcomes", "learningOutcomes"));

    private final JsonMapper jsonMapper;

    public List<Row> parse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Le fichier est vide");
        }
        String text;
        try {
            text = new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalArgumentException("Fichier illisible");
        }
        if (text.startsWith("﻿")) {
            text = text.substring(1);   // BOM ajoute par Excel
        }
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        String start = text.stripLeading();
        boolean json = name.endsWith(".json") || start.startsWith("[") || start.startsWith("{");

        List<Row> rows = json ? parseJson(text) : parseCsv(text);
        if (rows.isEmpty()) {
            throw new IllegalArgumentException("Aucun cours dans le fichier");
        }
        if (rows.size() > MAX_ROWS) {
            throw new IllegalArgumentException("Trop de lignes (" + MAX_ROWS + " maximum)");
        }
        return rows;
    }

    // ---------- JSON : [ {"titre": "...", ...}, ... ]  ou  {"courses": [ ... ]} ----------

    private List<Row> parseJson(String text) {
        Object root;
        try {
            root = jsonMapper.readValue(text, Object.class);
        } catch (Exception e) {
            throw new IllegalArgumentException("JSON invalide : " + firstLine(e.getMessage()));
        }
        if (root instanceof Map<?, ?> map && map.get("courses") instanceof List<?> list) {
            root = list;
        }
        if (!(root instanceof List<?> items)) {
            throw new IllegalArgumentException("Le JSON doit etre une liste de cours : [ {...}, {...} ]");
        }
        List<Row> rows = new ArrayList<>();
        int index = 0;
        for (Object item : items) {
            index++;
            if (!(item instanceof Map<?, ?> obj)) {
                throw new IllegalArgumentException("Element " + index + " : un objet {...} est attendu");
            }
            Map<String, String> values = new HashMap<>();
            obj.forEach((k, v) -> {
                String field = ALIASES.get(normalize(String.valueOf(k)));
                if (field != null && v != null) {
                    // une liste JSON ["Python", "SQL"] devient "Python|SQL"
                    values.put(field, v instanceof List<?> l
                            ? String.join("|", l.stream().map(String::valueOf).toList())
                            : String.valueOf(v));
                }
            });
            rows.add(new Row(index, values));
        }
        return rows;
    }

    // ---------- CSV : 1re ligne = en-tetes, separateur ; ou , (detecte automatiquement) ----------

    private List<Row> parseCsv(String text) {
        String headerLine = text.lines().findFirst().orElse("");
        char sep = count(headerLine, ';') >= count(headerLine, ',') ? ';' : ',';

        List<List<String>> records = new ArrayList<>();
        List<Integer> lineNumbers = new ArrayList<>();
        List<String> current = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean inQuotes = false;
        int line = 1, recordStart = 1;

        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (inQuotes) {
                if (c == '"' && i + 1 < text.length() && text.charAt(i + 1) == '"') {
                    field.append('"');   // "" dans une case entre guillemets = un guillemet
                    i++;
                } else if (c == '"') {
                    inQuotes = false;
                } else {
                    if (c == '\n') line++;
                    field.append(c);
                }
            } else if (c == '"') {
                inQuotes = true;
            } else if (c == sep) {
                current.add(field.toString());
                field.setLength(0);
            } else if (c == '\n' || c == '\r') {
                if (c == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') i++;
                current.add(field.toString());
                field.setLength(0);
                records.add(current);
                lineNumbers.add(recordStart);
                current = new ArrayList<>();
                line++;
                recordStart = line;
            } else {
                field.append(c);
            }
        }
        if (field.length() > 0 || !current.isEmpty()) {
            current.add(field.toString());
            records.add(current);
            lineNumbers.add(recordStart);
        }
        if (records.isEmpty()) {
            return List.of();
        }

        // en-tetes -> champs connus (les colonnes inconnues sont ignorees)
        List<String> headers = records.get(0).stream().map(h -> ALIASES.get(normalize(h))).toList();
        if (!headers.contains("title")) {
            throw new IllegalArgumentException("Colonne \"titre\" introuvable dans la 1re ligne du CSV");
        }
        List<Row> rows = new ArrayList<>();
        for (int r = 1; r < records.size(); r++) {
            List<String> cells = records.get(r);
            if (cells.stream().allMatch(String::isBlank)) {
                continue;   // ligne vide
            }
            Map<String, String> values = new HashMap<>();
            for (int col = 0; col < headers.size() && col < cells.size(); col++) {
                if (headers.get(col) != null) {
                    values.put(headers.get(col), cells.get(col));
                }
            }
            rows.add(new Row(lineNumbers.get(r), values));
        }
        return rows;
    }

    /** "Durée (heures)" -> "dureeheures" : minuscules, sans accents, sans espaces ni ponctuation. */
    public static String normalize(String s) {
        String noAccents = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return noAccents.toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    private static long count(String s, char c) {
        return s.chars().filter(ch -> ch == c).count();
    }

    private static String firstLine(String s) {
        return s == null ? "" : s.lines().findFirst().orElse("");
    }
}
