package com.utp.horario.application.service;

import com.utp.horario.infrastructure.entities.NetworkingPostMediaEntity;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostMediaRepository;
import com.utp.horario.infrastructure.storage.SupabaseStorageService;
import com.utp.horario.interfaces.rest.dto.NetworkingPostMediaDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NetworkingMediaServiceTest {

    private final JPANetworkingPostMediaRepository mediaRepository = mock(JPANetworkingPostMediaRepository.class);
    private final SupabaseStorageService storageService = mock(SupabaseStorageService.class);
    private final NetworkingMediaService service = new NetworkingMediaService(mediaRepository, storageService);

    @BeforeEach
    void setUp() {
        service.videoEnabled = false;
        service.bucket = "networking";
        service.maxImagesPerPost = 4;
        service.maxOptimizedBytes = 3L * 1024 * 1024;
        service.maxThumbnailBytes = 512L * 1024;
        service.maxPendingPerOwner = 20;
        service.maxDailyUploadsPerOwner = 100;
        service.pendingTtlHours = 24;

        when(storageService.isConfigured()).thenReturn(true);
        when(storageService.publicUrl(any(), any())).thenAnswer(invocation ->
                "https://cdn.example.test/" + invocation.getArgument(0) + "/" + invocation.getArgument(1));
        when(mediaRepository.save(any(NetworkingPostMediaEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(mediaRepository.saveAll(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(mediaRepository.countByOwnerCodeAndStatus(any(), any())).thenReturn(0L);
        when(mediaRepository.countByOwnerCodeAndCreatedAtAfter(any(), any())).thenReturn(0L);
    }

    @Test
    void uploadImagePersistsPendingAndUploadsOptimizedPair() throws Exception {
        MockMultipartFile original = webpFile("original", 800, 600, "image/webp");
        MockMultipartFile thumbnail = webpFile("thumbnail", 320, 240, "image/webp");

        NetworkingPostMediaDto dto = service.uploadImage("u23307609", original, thumbnail);

        assertEquals("IMAGE", dto.getKind());
        assertEquals(800, dto.getWidth());
        assertEquals(600, dto.getHeight());
        assertTrue(dto.getOriginalUrl().endsWith("/original.webp"));
        assertTrue(dto.getThumbnailUrl().endsWith("/thumb.webp"));

        ArgumentCaptor<NetworkingPostMediaEntity> captor =
                ArgumentCaptor.forClass(NetworkingPostMediaEntity.class);
        verify(mediaRepository).save(captor.capture());
        NetworkingPostMediaEntity saved = captor.getValue();
        assertEquals("U23307609", saved.getOwnerCode());
        assertEquals("PENDING", saved.getStatus());
        assertEquals(null, saved.getPostId());
        assertEquals(null, saved.getDurationSeconds());
        assertTrue(saved.getOriginalPath().startsWith("networking/U23307609/"));
        assertTrue(saved.getOriginalPath().endsWith("/original.webp"));

        verify(storageService, times(2)).upload(eq("networking"), any(), any(byte[].class), eq("image/webp"));
    }

    @Test
    void uploadRejectsVideoWhileDisabled() {
        MockMultipartFile video = new MockMultipartFile(
                "original", "clip.mp4", "video/mp4", "fake-video".getBytes(StandardCharsets.UTF_8));
        MockMultipartFile thumbnail = webpFile("thumbnail", 320, 240, "image/webp");

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.uploadImage("U23307609", video, thumbnail));

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        assertTrue(error.getReason().contains("desactivada"));
    }

    @Test
    void uploadRejectsFakeWebpByMagicBytes() {
        byte[] jpegMagic = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};
        MockMultipartFile fake = new MockMultipartFile("original", "foto.webp", "image/webp", jpegMagic);
        MockMultipartFile thumbnail = webpFile("thumbnail", 320, 240, "image/webp");

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.uploadImage("U23307609", fake, thumbnail));
        assertTrue(error.getMessage().contains("WebP"));
    }

    @Test
    void uploadRejectsNonWebpContentType() {
        MockMultipartFile png = webpFile("original", 800, 600, "image/png");

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.uploadImage("U23307609", png, webpFile("thumbnail", 320, 240, "image/webp")));
        assertTrue(error.getMessage().contains("WebP"));
    }

    @Test
    void uploadFailsWith503WhenStorageNotConfigured() {
        when(storageService.isConfigured()).thenReturn(false);

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.uploadImage("U23307609",
                        webpFile("original", 800, 600, "image/webp"),
                        webpFile("thumbnail", 320, 240, "image/webp")));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatusCode());
    }

    @Test
    void uploadFailsWith429WhenPendingQuotaReached() {
        when(mediaRepository.countByOwnerCodeAndStatus("U23307609", "PENDING")).thenReturn(20L);

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.uploadImage("U23307609",
                        webpFile("original", 800, 600, "image/webp"),
                        webpFile("thumbnail", 320, 240, "image/webp")));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, error.getStatusCode());
    }

    @Test
    void validateAttachableRejectsOtherOwnersMedia() {
        NetworkingPostMediaEntity foreign = pendingMedia("media-1", "U23238787");
        when(mediaRepository.findById("media-1")).thenReturn(Optional.of(foreign));

        assertThrows(AccessDeniedException.class,
                () -> service.validateAttachable("U23307609", List.of("media-1")));
    }

    @Test
    void validateAttachableRejectsAlreadyAttachedMedia() {
        NetworkingPostMediaEntity attached = pendingMedia("media-1", "U23307609");
        attached.setStatus("READY");
        attached.setPostId("post-9");
        when(mediaRepository.findById("media-1")).thenReturn(Optional.of(attached));

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.validateAttachable("U23307609", List.of("media-1")));
        assertTrue(error.getMessage().contains("ya está publicada"));
    }

    @Test
    void validateAttachableRejectsTooManyImages() {
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.validateAttachable("U23307609",
                        List.of("media-1", "media-2", "media-3", "media-4", "media-5")));
        assertTrue(error.getMessage().contains("hasta 4"));
    }

    @Test
    void deletePendingRejectsAttachedMediaWith409() {
        NetworkingPostMediaEntity attached = pendingMedia("media-1", "U23307609");
        attached.setStatus("READY");
        attached.setPostId("post-9");
        when(mediaRepository.findById("media-1")).thenReturn(Optional.of(attached));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.deletePending("U23307609", "media-1"));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
    }

    @Test
    void deletePendingRemovesOwnPendingMedia() throws Exception {
        NetworkingPostMediaEntity pending = pendingMedia("media-1", "U23307609");
        when(mediaRepository.findById("media-1")).thenReturn(Optional.of(pending));

        service.deletePending("U23307609", "media-1");

        verify(storageService).delete("networking", pending.getOriginalPath());
        verify(storageService).delete("networking", pending.getThumbnailPath());
        verify(mediaRepository).deleteById("media-1");
    }

    @Test
    void parseWebPDimensionsReadsVp8xHeader() {
        int[] dimensions = NetworkingMediaService.parseWebPDimensions(webpBytes(1024, 768));
        assertNotNull(dimensions);
        assertEquals(1024, dimensions[0]);
        assertEquals(768, dimensions[1]);
    }

    private NetworkingPostMediaEntity pendingMedia(String id, String owner) {
        return NetworkingPostMediaEntity.builder()
                .id(id)
                .ownerCode(owner)
                .mediaKind("IMAGE")
                .status("PENDING")
                .storageBucket("networking")
                .originalPath("networking/" + owner + "/2026/12/" + id + "/original.webp")
                .thumbnailPath("networking/" + owner + "/2026/12/" + id + "/thumb.webp")
                .mimeType("image/webp")
                .originalSizeBytes(1024L)
                .thumbnailSizeBytes(256L)
                .sortOrder(0)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private MockMultipartFile webpFile(String name, int width, int height, String contentType) {
        return new MockMultipartFile(name, name + ".webp", contentType, webpBytes(width, height));
    }

    /** Cabecera WebP mínima VP8X con las dimensiones dadas (suficiente para magic + parser). */
    private byte[] webpBytes(int width, int height) {
        byte[] bytes = new byte[30];
        byte[] riff = "RIFF".getBytes(StandardCharsets.US_ASCII);
        byte[] webp = "WEBP".getBytes(StandardCharsets.US_ASCII);
        byte[] vp8x = "VP8X".getBytes(StandardCharsets.US_ASCII);
        System.arraycopy(riff, 0, bytes, 0, 4);
        System.arraycopy(webp, 0, bytes, 8, 4);
        System.arraycopy(vp8x, 0, bytes, 12, 4);
        int w = width - 1;
        int h = height - 1;
        bytes[24] = (byte) w;
        bytes[25] = (byte) (w >> 8);
        bytes[26] = (byte) (w >> 16);
        bytes[27] = (byte) h;
        bytes[28] = (byte) (h >> 8);
        bytes[29] = (byte) (h >> 16);
        return bytes;
    }
}
