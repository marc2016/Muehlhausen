package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps one saved game for each account. Its content is the game's own business.
 * Games from the time before accounts can still be read with their secret code.
 */
@RestController
class SaveController {

    private static final int MAX_BYTES = 16 * 1024;
    private static final Pattern CODE = Pattern.compile("[2-9A-HJ-NP-Z]{16}");

    private final JsonMapper json;
    private final JdbcClient database;
    private final Accounts accounts;

    SaveController(JsonMapper json, JdbcClient database, Accounts accounts) {
        this.json = json;
        this.database = database;
        this.accounts = accounts;
    }

    @GetMapping("/api/save")
    ResponseEntity<String> load(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        Account account = accounts.require(token, Role.PLAYER);
        return answer(database.sql("select game from account_game where account_id = ?").param(account.id())
            .query(String.class).optional());
    }

    @GetMapping(path = "/api/save", headers = "Save-Code")
    ResponseEntity<String> loadOld(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader("Save-Code") String code) {
        accounts.require(token, Role.PLAYER);
        if (!CODE.matcher(code).matches()) {
            return ResponseEntity.badRequest().build();
        }
        return answer(database.sql("select game from saved_game where code_hash = ?").param(Secrets.hash(code))
            .query(String.class).optional());
    }

    @PutMapping("/api/save")
    ResponseEntity<Void> save(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        InputStream body) throws IOException {
        Account account = accounts.require(token, Role.PLAYER);
        byte[] game = body.readNBytes(MAX_BYTES + 1);
        if (game.length > MAX_BYTES) {
            return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).build();
        }
        if (!isObject(game)) {
            return ResponseEntity.badRequest().build();
        }
        // The account may have been deleted a moment ago; then there is nothing to keep.
        database.sql("""
            insert into account_game (account_id, game)
            select id, cast(:game as json) from account where id = :id
            on conflict (account_id) do update set game = excluded.game, saved_at = now()
            """)
            .param("id", account.id())
            .param("game", new String(game, StandardCharsets.UTF_8))
            .update();
        return ResponseEntity.noContent().build();
    }

    private static ResponseEntity<String> answer(Optional<String> game) {
        return game
            .map(found -> ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .contentType(MediaType.APPLICATION_JSON).body(found))
            .orElseGet(() -> ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build());
    }

    private boolean isObject(byte[] game) {
        try {
            return json.readTree(game).isObject();
        } catch (JacksonException e) {
            return false;
        }
    }
}
