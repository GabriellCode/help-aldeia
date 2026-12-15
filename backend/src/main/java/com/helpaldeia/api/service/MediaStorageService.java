package com.helpaldeia.api.service;

import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.enums.MediaType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class MediaStorageService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif"
    );
    private static final Set<String> ALLOWED_VIDEO_TYPES = Set.of(
            "video/mp4", "video/webm"
    );

    private final Path storageRoot;

    public MediaStorageService(@Value("${app.media.storage-dir:./uploads}") String storageDir) throws IOException {
        this.storageRoot = Path.of(storageDir).toAbsolutePath().normalize();
        Files.createDirectories(this.storageRoot);
    }

    public StoredMedia store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Arquivo vazio.");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        MediaType mediaType;
        if (ALLOWED_IMAGE_TYPES.contains(contentType)) {
            mediaType = MediaType.IMAGE;
        } else if (ALLOWED_VIDEO_TYPES.contains(contentType)) {
            mediaType = MediaType.VIDEO;
        } else {
            throw new BusinessRuleException("Formato não suportado. Envie JPG, PNG, WebP, MP4 ou WebM.");
        }

        String originalName = file.getOriginalFilename() == null ? "arquivo" : file.getOriginalFilename();
        String ext = "";
        int dot = originalName.lastIndexOf('.');
        if (dot >= 0 && dot < originalName.length() - 1) {
            ext = originalName.substring(dot).replaceAll("[^a-zA-Z0-9.]", "").toLowerCase();
        }
        if (ext.isBlank()) {
            ext = mediaType == MediaType.VIDEO ? ".mp4" : ".jpg";
        }

        String filename = UUID.randomUUID() + ext;
        Path target = storageRoot.resolve(filename).normalize();
        if (!target.startsWith(storageRoot)) {
            throw new BusinessRuleException("Caminho de arquivo inválido.");
        }

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new BusinessRuleException("Falha ao salvar o arquivo no servidor.");
        }

        return new StoredMedia("/api/v1/media/files/" + filename, mediaType, contentType);
    }

    public Resource loadAsResource(String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new ResourceNotFoundException("Arquivo não encontrado.");
        }
        Path file = storageRoot.resolve(filename).normalize();
        if (!file.startsWith(storageRoot) || !Files.exists(file)) {
            throw new ResourceNotFoundException("Arquivo não encontrado.");
        }
        try {
            return new UrlResource(file.toUri());
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Arquivo não encontrado.");
        }
    }

    public record StoredMedia(String url, MediaType mediaType, String contentType) {}
}
