package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.NetworkingMediaService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import com.utp.horario.interfaces.rest.dto.NetworkingPostMediaDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Subida de imágenes optimizadas para Publicaciones. Doble ruteo institucional
 * ({@code /networking} y {@code /api/v1/networking}) como el resto del módulo.
 * La identidad sale siempre del JWT ({@code @CurrentStudent}); la media nace
 * PENDING y recién se adjunta al crear el post con sus ids.
 *
 * Solo imágenes WebP en V1: un video es rechazado por el servicio (flag
 * `app.networking.media.video-enabled=false`) aunque se fuerce la petición.
 */
@Tag(name = "05. Networking Presencial", description = "Mesas de estudio en campus (Study Beacons) y Matching Dual")
@RestController
@RequestMapping({"/networking", "/api/v1/networking"})
@RequiredArgsConstructor
public class NetworkingMediaController {

    private final NetworkingMediaService networkingMediaService;

    @Operation(summary = "Sube una imagen optimizada (original + thumbnail WebP) lista para adjuntar a una publicación")
    @PostMapping(value = "/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<NetworkingPostMediaDto>> uploadMedia(
            @CurrentStudent String studentId,
            @RequestPart("original") MultipartFile original,
            @RequestPart("thumbnail") MultipartFile thumbnail) {
        NetworkingPostMediaDto uploaded = networkingMediaService.uploadImage(studentId, original, thumbnail);
        return ResponseEntity.ok(ApiResponse.ok("Imagen subida correctamente", uploaded));
    }

    @Operation(summary = "Elimina una imagen subida aún no adjuntada (del dueño autenticado)")
    @DeleteMapping("/media/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePendingMedia(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        networkingMediaService.deletePending(studentId, id);
        return ResponseEntity.ok(ApiResponse.ok("Imagen eliminada", null));
    }
}
