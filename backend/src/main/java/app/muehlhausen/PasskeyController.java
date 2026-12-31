package app.muehlhausen;

import app.muehlhausen.AccountController.Me;
import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import app.muehlhausen.Passkeys.Passkey;
import app.muehlhausen.Passkeys.Question;
import com.fasterxml.jackson.annotation.JsonRawValue;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

/** Signing in with a passkey, and what players do with theirs. */
@RestController
class PasskeyController {

    /** The options are JSON already. */
    record Ask(String ticket, @JsonRawValue String options) {
    }

    record Password(String password) {
    }

    /** What the device answered. Only a new passkey has a name. */
    record Answer(String ticket, String name, JsonNode credential) {
    }

    private final Accounts accounts;
    private final Passkeys passkeys;
    private final AccountController sessions;
    private final AdminLog log;

    PasskeyController(Accounts accounts, Passkeys passkeys, AccountController sessions, AdminLog log) {
        this.log = log;
        this.accounts = accounts;
        this.passkeys = passkeys;
        this.sessions = sessions;
    }

    @GetMapping("/api/account/passkeys")
    ResponseEntity<List<Passkey>> list(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        return answer(passkeys.of(accounts.require(token, Role.PLAYER)));
    }

    /** Asks for the password, so that nobody adds a passkey in a browser that was left open. */
    @PostMapping("/api/account/passkeys/options")
    ResponseEntity<Ask> askForNew(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Password given, HttpServletRequest request) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.confirm(account, given.password());
        return ask(passkeys.askForNew(account, request.getServerName()));
    }

    @PostMapping("/api/account/passkeys")
    ResponseEntity<List<Passkey>> add(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Answer given, HttpServletRequest request) {
        Account account = accounts.require(token, Role.PLAYER);
        passkeys.add(account, request.getServerName(), given.ticket(), given.name(), String.valueOf(given.credential()));
        log.player(account, "passkey", null);
        return answer(passkeys.of(account));
    }

    @DeleteMapping("/api/account/passkeys/{id}")
    ResponseEntity<List<Passkey>> remove(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @PathVariable long id) {
        Account account = accounts.require(token, Role.PLAYER);
        if (passkeys.remove(account, id)) {
            log.player(account, "no-passkey", null);
        }
        return answer(passkeys.of(account));
    }

    @PostMapping("/api/session/passkey/options")
    ResponseEntity<Ask> askWho(HttpServletRequest request) {
        return ask(passkeys.askWho(request.getServerName()));
    }

    @PostMapping("/api/session/passkey")
    ResponseEntity<Me> signIn(@RequestBody Answer given, HttpServletRequest request) {
        Account account = passkeys.signIn(request.getServerName(), given.ticket(), String.valueOf(given.credential()));
        log.player(account, "sign-in", "passkey");
        return sessions.enter(account, request);
    }

    private static ResponseEntity<Ask> ask(Question question) {
        return answer(new Ask(question.ticket(), question.options()));
    }

    private static <T> ResponseEntity<T> answer(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
