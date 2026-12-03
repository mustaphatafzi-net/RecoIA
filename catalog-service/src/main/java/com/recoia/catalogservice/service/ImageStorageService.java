package com.recoia.catalogservice.service;

import com.recoia.catalogservice.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Enregistre les images envoyees par l'admin dans un dossier du disque
 * (app.upload-dir, "uploads" par defaut) sous un nom aleatoire.
 */
@Service
public class ImageStorageService {

    // type MIME accepte -> extension du fichier enregistre
    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "image/gif", "gif");

    // un nom genere par store() : uuid + extension. Empeche de lire "../../secret.txt"
    private static final Pattern SAFE_NAME = Pattern.compile("[a-f0-9\\-]{36}\\.(jpg|png|webp|gif)");

    private final Path directory;

    public ImageStorageService(@Value("${app.upload-dir:uploads}") String uploadDir) {
        this.directory = Path.of(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(directory);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de creer le dossier " + directory, e);
        }
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Aucun fichier recu");
        }
        String extension = ALLOWED.get(file.getContentType());
        if (extension == null) {
            throw new IllegalArgumentException("Format non accepte : JPEG, PNG, WebP ou GIF uniquement");
        }
        String filename = UUID.randomUUID() + "." + extension;
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, directory.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Echec de l'enregistrement de l'image", e);
        }
        return filename;
    }

    public Resource load(String filename) {
        Path file = directory.resolve(filename).normalize();
        if (!SAFE_NAME.matcher(filename).matches() || !Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Image introuvable : " + filename);
        }
        return new PathResource(file);
    }
}
