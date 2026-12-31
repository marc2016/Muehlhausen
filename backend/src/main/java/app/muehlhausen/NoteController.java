package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/**
 * Keeps what admins note while they walk through the village.
 * Only admins may see and change them. Scripts send the admin code instead of a session.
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

        /** Is it at the same place with the same text? */
        boolean says(Note other) {
            return text.equals(other.text) && x == other.x && y == other.y;
        }

        private static boolean isShort(String value) {
            return value != null && value.length() <= 100 && value.indexOf(0) < 0;
        }
    }

    private static final Pattern ID = Pattern.compile("[0-9a-f]{32}");
    private static final int MAX_NOTES = 1000;

    /** For all together, since nobody is signed in. Admins with a session do not need the code. */
    private final Throttle wrongCodes = new Throttle(100, Duration.ofMinutes(15));
    private final JdbcClient database;
    private final AdminCode adminCode;
    private final Accounts accounts;
    private final AdminLog log;

    NoteController(JdbcClient database, AdminCode adminCode, Accounts accounts, AdminLog log) {
        this.log = log;
        this.database = database;
        this.adminCode = adminCode;
        this.accounts = accounts;
    }

    @GetMapping("/api/notes")
    ResponseEntity<List<Note>> list(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader(name = "Admin-Code", defaultValue = "") String code) {
        check(token, code);
        List<Note> notes = database.sql("select * from note order by at, id").query(NoteController::read).list();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(notes);
    }

    @PutMapping("/api/notes/{id}")
    ResponseEntity<Void> save(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id, @RequestBody Note note) {
        Account self = check(token, code);
        if (!note.isValid() || !note.id().equals(id)) {
            return ResponseEntity.badRequest().build();
        }
        Optional<Note> before = find(id);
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
        // A game that got no answer sends the same note again.
        if (saved == 1 && before.filter(note::says).isEmpty()) {
            log.add(self, before.isEmpty() ? "note" : "note-changed", null, note.street());
        }
        return ResponseEntity.status(saved == 1 ? HttpStatus.NO_CONTENT : HttpStatus.INSUFFICIENT_STORAGE).build();
    }

    @DeleteMapping("/api/notes/{id}")
    ResponseEntity<Void> delete(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader(name = "Admin-Code", defaultValue = "") String code,
        @PathVariable String id) {
        Account self = check(token, code);
        if (!ID.matcher(id).matches()) {
            return ResponseEntity.badRequest().build();
        }
        database.sql("delete from note where id = ? returning street").param(id).query(String.class).optional()
            .ifPresent(street -> log.add(self, "note-deleted", null, street));
        return ResponseEntity.noContent().build();
    }

    private Optional<Note> find(String id) {
        return database.sql("select * from note where id = ?").param(id).query(NoteController::read).optional();
    }

    private static Note read(ResultSet row, int number) throws SQLException {
        return new Note(row.getString("id"), row.getString("text"), row.getDouble("x"), row.getDouble("y"),
            row.getString("street"), row.getString("facing"),
            row.getObject("at", OffsetDateTime.class).toInstant(), row.getString("version"));
    }

    /** Returns the admin, or null for a script with the code. */
    private Account check(String token, String code) {
        Optional<Account> admin = accounts.signedIn(token).filter(account -> account.role() == Role.ADMIN);
        if (admin.isPresent()) {
            return admin.get();
        }
        if (!code.isEmpty()) {
            wrongCodes.check("");
            if (adminCode.matches(code)) {
                return null;
            }
            wrongCodes.count("");
        }
        throw new Refusal(HttpStatus.FORBIDDEN, "role");
    }
}
