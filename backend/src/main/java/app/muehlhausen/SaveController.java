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
 * Keeps one saved game for each account. Its content is the game's own business. Whoever
 * saves names the version that their game is based on. If another device has saved since,
 * the server refuses and answers with what it has, so that the game can put both together.
 * Games from the time before accounts can still be read with their secret code.
 */
@RestController
class SaveController {

    /** The version of the saved game, from 1; whoever knows of none sends 0. */
    static final String VERSION = "Save-Version";
    /** Whose game the page shows. All tabs of a browser share one session, which may have changed. */
    static final String ACCOUNT = "Save-Account";
    private static final int MAX_BYTES = 16 * 1024;
    private static final Pattern CODE = Pattern.compile("[2-9A-HJ-NP-Z]{16}");

    private record Saved(String game, long version) {
    }

    private final JsonMapper json;
    private final JdbcClient database;
    private final Accounts accounts;

    SaveController(JsonMapper json, JdbcClient database, Accounts accounts) {
        this.json = json;
        this.database = database;
        this.accounts = accounts;
    }

    @GetMapping("/api/save")
    ResponseEntity<String> load(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader(name = ACCOUNT, required = false) Long expected) {
        Account account = require(token, expected);
        return find(account)
            .map(saved -> answer(HttpStatus.OK, saved))
            .orElseGet(() -> answer(HttpStatus.NOT_FOUND, new Saved(null, 0)));
    }

    @GetMapping(path = "/api/save", headers = "Save-Code")
    ResponseEntity<String> loadOld(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader("Save-Code") String code) {
        accounts.require(token, Role.PLAYER);
        if (!CODE.matcher(code).matches()) {
            return ResponseEntity.badRequest().build();
        }
        return database.sql("select game from saved_game where code_hash = ?").param(Secrets.hash(code))
            .query(String.class).optional()
            .map(game -> ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .contentType(MediaType.APPLICATION_JSON).body(game))
            .orElseGet(() -> ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build());
    }

    @PutMapping("/api/save")
    ResponseEntity<String> save(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestHeader(name = VERSION, required = false) Long known,
        @RequestHeader(name = ACCOUNT, required = false) Long expected, InputStream body) throws IOException {
        Account account = require(token, expected);
        if (known == null) {
            // A page from before there were versions: it would replace what it has not seen.
            return ResponseEntity.status(HttpStatus.PRECONDITION_REQUIRED).build();
        }
        byte[] game = body.readNBytes(MAX_BYTES + 1);
        if (game.length > MAX_BYTES) {
            return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).build();
        }
        if (!isObject(game)) {
            return ResponseEntity.badRequest().build();
        }
        // One statement each, so that of two devices saving at once only one gets through.
        int changed = database.sql(known == 0 ? """
            insert into account_game (account_id, game)
            select id, cast(:game as json) from account where id = :id
            on conflict (account_id) do nothing
            """ : """
            update account_game set game = cast(:game as json), version = version + 1, saved_at = now()
            where account_id = :id and version = :known
            """)
            .param("id", account.id())
            .param("known", known)
            .param("game", new String(game, StandardCharsets.UTF_8))
            .update();
        if (changed == 0) {
            return answer(HttpStatus.CONFLICT, find(account).orElse(new Saved(null, 0)));
        }
        return answer(HttpStatus.NO_CONTENT, new Saved(null, known + 1));
    }

    /** Refuses whoever is not signed in, or shows the game of another account. */
    private Account require(String token, Long expected) {
        Account account = accounts.require(token, Role.PLAYER);
        if (expected != null && expected != account.id()) {
            throw new Refusal(HttpStatus.FORBIDDEN, "signed-out");
        }
        return account;
    }

    private Optional<Saved> find(Account account) {
        return database.sql("select game, version from account_game where account_id = ?").param(account.id())
            .query((row, number) -> new Saved(row.getString("game"), row.getLong("version"))).optional();
    }

    private static ResponseEntity<String> answer(HttpStatus status, Saved saved) {
        ResponseEntity.BodyBuilder answer = ResponseEntity.status(status).cacheControl(CacheControl.noStore())
            .header(VERSION, Long.toString(saved.version()));
        return saved.game() == null ? answer.build()
            : answer.contentType(MediaType.APPLICATION_JSON).body(saved.game());
    }

    private boolean isObject(byte[] game) {
        try {
            return json.readTree(game).isObject();
        } catch (JacksonException e) {
            return false;
        }
    }
}
