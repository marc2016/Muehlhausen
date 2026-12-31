package app.muehlhausen;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps saved games in the database. Whoever knows the secret code of a game may
 * read and replace it. Its content is the game's own business.
 */
@RestController
class SaveController {

    private static final int MAX_BYTES = 16 * 1024;
    private static final Pattern CODE = Pattern.compile("[2-9A-HJ-NP-Z]{16}");

    private final JsonMapper json;
    private final JdbcClient database;
    private final int maxSaves;

    SaveController(JsonMapper json, JdbcClient database, @Value("${muehlhausen.max-saves}") int maxSaves) {
        this.json = json;
        this.database = database;
        this.maxSaves = maxSaves;
    }

    @GetMapping("/api/save")
    ResponseEntity<String> load(@RequestHeader("Save-Code") String code) {
        if (!CODE.matcher(code).matches()) {
            return ResponseEntity.badRequest().build();
        }
        return database.sql("select game from saved_game where code_hash = ?").param(hash(code))
            .query(String.class).optional()
            .map(game -> ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .contentType(MediaType.APPLICATION_JSON).body(game))
            .orElseGet(() -> ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build());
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
        // The limit is for new games only. Two at the same moment may exceed it by one.
        int saved = database.sql("""
            insert into saved_game (code_hash, game)
            select :hash, cast(:game as json)
            where exists (select 1 from saved_game where code_hash = :hash)
               or (select count(*) from saved_game) < :max
            on conflict (code_hash) do update set game = excluded.game, saved_at = now()
            """)
            .param("hash", hash(code))
            .param("game", new String(game, StandardCharsets.UTF_8))
            .param("max", maxSaves)
            .update();
        return ResponseEntity.status(saved == 1 ? HttpStatus.NO_CONTENT : HttpStatus.INSUFFICIENT_STORAGE).build();
    }

    private boolean isObject(byte[] game) {
        try {
            return json.readTree(game).isObject();
        } catch (JacksonException e) {
            return false;
        }
    }

    /** Only the hash is stored, so that the database does not give the codes away. */
    private static String hash(String code) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.US_ASCII));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
