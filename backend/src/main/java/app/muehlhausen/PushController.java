package app.muehlhausen;

import app.muehlhausen.Accounts.Role;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Browsers say here whether they want notifications while the game is closed. */
@RestController
class PushController {

    /** The key of the server, and whether and of what this browser hears. */
    record State(String key, boolean on, boolean arrivals, boolean messages) {
    }

    /** What the browser got from its push service. */
    record Subscription(String endpoint, String key, String secret, boolean arrivals, boolean messages) {
    }

    private final Accounts accounts;
    private final Pushes pushes;
    private final PushClient client;

    PushController(Accounts accounts, Pushes pushes, PushClient client) {
        this.accounts = accounts;
        this.pushes = pushes;
        this.client = client;
    }

    @GetMapping("/api/push")
    ResponseEntity<State> state(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        accounts.require(token, Role.PLAYER);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(pushes.of(token)
            .map(wishes -> new State(client.publicKey(), true, wishes.arrivals(), wishes.messages()))
            .orElseGet(() -> new State(client.publicKey(), false, true, true)));
    }

    @PutMapping("/api/push")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Subscription given) {
        accounts.require(token, Role.PLAYER);
        pushes.add(token, given.endpoint(), given.key(), given.secret(),
            new Pushes.Wishes(given.arrivals(), given.messages()));
    }

    @DeleteMapping("/api/push")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        accounts.require(token, Role.PLAYER);
        pushes.remove(token);
    }
}
