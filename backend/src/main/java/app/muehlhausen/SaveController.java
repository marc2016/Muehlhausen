package app.muehlhausen;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps saved games, one file each. Whoever knows the secret code of a game may
 * read and replace it. Its content is the game's own business.
 */
@RestController
class SaveController {

    private static final int MAX_BYTES = 16 * 1024;
    private static final Pattern CODE = Pattern.compile("[2-9A-HJ-NP-Z]{16}");

    private final JsonMapper json;
    private final Path folder;
    private final int maxSaves;
    private int saves;

    SaveController(JsonMapper json, @Value("${muehlhausen.save-dir}") Path folder,
        @Value("${muehlhausen.max-saves}") int maxSaves) throws IOException {
        this.json = json;
        this.folder = Files.createDirectories(folder);
        this.maxSaves = maxSaves;
        try (Stream<Path> files = Files.list(folder)) {
            saves = (int) files.filter(file -> file.toString().endsWith(".json")).count();
        }
    }

    @GetMapping("/api/save")
    ResponseEntity<byte[]> load(@RequestHeader("Save-Code") String code) throws IOException {
        if (!CODE.matcher(code).matches()) {
            return ResponseEntity.badRequest().build();
        }
        Path file = file(code);
        if (!Files.exists(file)) {
            return ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build();
        }
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .contentType(MediaType.APPLICATION_JSON)
            .body(Files.readAllBytes(file));
    }

    @PutMapping("/api/save")
    ResponseEntity<Void> save(@RequestHeader("Save-Code") String code, InputStream body) throws IOException {
        byte[] game = body.readNBytes(MAX_BYTES + 1);
        if (game.length > MAX_BYTES) {
            return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).build();
        }
        if (!CODE.matcher(code).matches() || !isObject(game)) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.status(store(file(code), game)).build();
    }

    private synchronized HttpStatus store(Path file, byte[] game) throws IOException {
        boolean added = !Files.exists(file);
        if (added && saves >= maxSaves) {
            return HttpStatus.INSUFFICIENT_STORAGE;
        }
        // Written aside first, so that a crash never leaves half a game.
        Path draft = folder.resolve("draft");
        Files.write(draft, game);
        Files.move(draft, file, StandardCopyOption.REPLACE_EXISTING);
        if (added) {
            saves++;
        }
        return HttpStatus.NO_CONTENT;
    }

    private boolean isObject(byte[] game) {
        try {
            return json.readTree(game).isObject();
        } catch (JacksonException e) {
            return false;
        }
    }

    /** The name is a hash, so that the files do not give the codes away. */
    private Path file(String code) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.US_ASCII));
            return folder.resolve(HexFormat.of().formatHex(hash) + ".json");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
