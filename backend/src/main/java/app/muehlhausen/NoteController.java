package app.muehlhausen;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Keeps what admins note while they walk through the village.
 * Every request needs the admin code. Without a configured code there are no notes.
 */
@RestController
class NoteController {

    /** A note and its place: metres from the top left of the map, street and direction. */
    record Note(String id, String text, double x, double y, String street, String facing, Instant at,
        String version) {

        boolean isValid() {
            return ID.matcher(id == null ? "" : id).matches()
                && text != null && !text.isBlank() && text.length() <= 2000 && text.indexOf(0) < 0
                && Double.isFinite(x) && Double.isFinite(y)
                && isShort(street) && isShort(facing) && at != null && isShort(version);
        }

        private static boolean isShort(String value) {
            return value != null && value.length() <= 100 && value.indexOf(0) < 0;
        }
    }

    private static final Pattern ID = Pattern.compile("[0-9a-f]{32}");
    private static final int MAX_NOTES = 1000;

    private final JdbcClient database;
    private final byte[] code;

    NoteController(JdbcClient database, @Value("${muehlhausen.admin-code}") String code) {
        // Browsers send the code in a header, which takes plain characters only.
        if (!code.isEmpty() && !code.matches("[!-~]{12,}")) {
            throw new IllegalStateException(
                "MUEHLHAUSEN_ADMIN_CODE must have at least 12 letters, digits or signs, without spaces or umlauts");
        }
        this.database = database;
        this.code = code.getBytes(StandardCharsets.US_ASCII);
    }

    @GetMapping("/api/notes")
    ResponseEntity<List<Note>> list(@RequestHeader(name = "Admin-Code", defaultValue = "") String code) {
        check(code);
        List<Note> notes = database.sql("select * from note order by at, id").query(NoteController::read).list();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(notes);
    }

    @PutMapping("/api/notes/{id}")
    ResponseEntity<Void> save(@RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id, @RequestBody Note note) {
        check(code);
        if (!note.isValid() || !note.id().equals(id)) {
            return ResponseEntity.badRequest().build();
        }
        int saved = database.sql("""
            insert into note (id, text, x, y, street, facing, at, version)
            select :id, :text, :x, :y, :street, :facing, :at, :version
            where exists (select 1 from note where id = :id) or (select count(*) from note) < :max
            on conflict (id) do update set text = excluded.text, x = excluded.x, y = excluded.y,
                street = excluded.street, facing = excluded.facing, at = excluded.at, version = excluded.version
            """)
            .param("id", id).param("text", note.text()).param("x", note.x()).param("y", note.y())
            .param("street", note.street()).param("facing", note.facing())
            .param("at", note.at().atOffset(ZoneOffset.UTC)).param("version", note.version())
            .param("max", MAX_NOTES)
            .update();
        return ResponseEntity.status(saved == 1 ? HttpStatus.NO_CONTENT : HttpStatus.INSUFFICIENT_STORAGE).build();
    }

    @DeleteMapping("/api/notes/{id}")
    ResponseEntity<Void> delete(@RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id) {
        check(code);
        if (!ID.matcher(id).matches()) {
            return ResponseEntity.badRequest().build();
        }
        database.sql("delete from note where id = ?").param(id).update();
        return ResponseEntity.noContent().build();
    }

    private static Note read(ResultSet row, int number) throws SQLException {
        return new Note(row.getString("id"), row.getString("text"), row.getDouble("x"), row.getDouble("y"),
            row.getString("street"), row.getString("facing"),
            row.getObject("at", OffsetDateTime.class).toInstant(), row.getString("version"));
    }

    private void check(String given) {
        if (code.length == 0 || !MessageDigest.isEqual(code, given.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}
