package app.muehlhausen;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps what admins note while they walk through the village, one file each.
 * Every request needs the admin code. Without a configured code there are no notes.
 */
@RestController
class NoteController {

    /** A note and its place: metres from the top left of the map, street and direction. */
    record Note(String id, String text, double x, double y, String street, String facing, Instant at,
        String version) {

        boolean isValid() {
            return ID.matcher(id == null ? "" : id).matches()
                && text != null && !text.isBlank() && text.length() <= 2000
                && Double.isFinite(x) && Double.isFinite(y)
                && isShort(street) && isShort(facing) && at != null && isShort(version);
        }

        private static boolean isShort(String value) {
            return value != null && value.length() <= 100;
        }
    }

    private static final Pattern ID = Pattern.compile("[0-9a-f]{32}");
    private static final int MAX_NOTES = 1000;

    private final JsonMapper json;
    private final Path folder;
    private final byte[] code;

    NoteController(JsonMapper json, @Value("${muehlhausen.notes-dir}") Path folder,
        @Value("${muehlhausen.admin-code}") String code) {
        // Browsers send the code in a header, which takes plain characters only.
        if (!code.isEmpty() && !code.matches("[!-~]{12,}")) {
            throw new IllegalStateException(
                "MUEHLHAUSEN_ADMIN_CODE must have at least 12 letters, digits or signs, without spaces or umlauts");
        }
        this.json = json;
        this.folder = folder;
        this.code = code.getBytes(StandardCharsets.US_ASCII);
    }

    @GetMapping("/api/notes")
    synchronized ResponseEntity<List<Note>> list(
        @RequestHeader(name = "Admin-Code", defaultValue = "") String code) throws IOException {
        check(code);
        List<Note> notes = files().stream()
            .map(file -> json.readValue(file, Note.class))
            .sorted(Comparator.comparing(Note::at))
            .toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(notes);
    }

    @PutMapping("/api/notes/{id}")
    synchronized ResponseEntity<Void> save(@RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id, @RequestBody Note note) throws IOException {
        check(code);
        if (!note.isValid() || !note.id().equals(id)) {
            return ResponseEntity.badRequest().build();
        }
        Files.createDirectories(folder);
        Path file = folder.resolve(id + ".json");
        if (!Files.exists(file) && files().size() >= MAX_NOTES) {
            return ResponseEntity.status(HttpStatus.INSUFFICIENT_STORAGE).build();
        }
        // Written aside first, so that a crash never leaves half a note.
        Path draft = folder.resolve("draft");
        Files.write(draft, json.writeValueAsBytes(note));
        Files.move(draft, file, StandardCopyOption.REPLACE_EXISTING);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/notes/{id}")
    synchronized ResponseEntity<Void> delete(@RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id) throws IOException {
        check(code);
        if (!ID.matcher(id).matches()) {
            return ResponseEntity.badRequest().build();
        }
        Files.deleteIfExists(folder.resolve(id + ".json"));
        return ResponseEntity.noContent().build();
    }

    private void check(String given) {
        if (code.length == 0 || !MessageDigest.isEqual(code, given.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }

    private List<Path> files() throws IOException {
        if (!Files.exists(folder)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(folder)) {
            return files.filter(file -> file.toString().endsWith(".json")).toList();
        }
    }
}
