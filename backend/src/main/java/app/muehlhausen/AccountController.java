package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.util.Optional;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * What players do with their own account. A cookie keeps them signed in. Browsers send
 * it only from the game's own pages, and other sites cannot send JSON here.
 */
@RestController
class AccountController {

    static final String COOKIE = "muehlhausen-session";

    record Me(long id, String name, String role) {

        static Me of(Account account) {
            return new Me(account.id(), account.name(), account.role().text());
        }
    }

    /** Who is signed in, if anybody, and whether new players may register. */
    record State(Me account, boolean registration) {
    }

    record Credentials(String name, String password) {
    }

    record NewPassword(String password, String newPassword) {
    }

    record Code(String code) {
    }

    private final Accounts accounts;
    private final Village village;

    AccountController(Accounts accounts, Village village) {
        this.accounts = accounts;
        this.village = village;
    }

    @GetMapping("/api/account")
    ResponseEntity<State> state(@CookieValue(name = COOKIE, defaultValue = "") String token,
        HttpServletRequest request) {
        Optional<Account> account = accounts.signedIn(token);
        var answer = ResponseEntity.ok().cacheControl(CacheControl.noStore());
        account.ifPresent(player -> {
            accounts.visit(player, token);
            answer.header(HttpHeaders.SET_COOKIE, cookie(token, Accounts.SESSION, request));
        });
        return answer.body(new State(account.map(Me::of).orElse(null), accounts.isRegistrationOpen()));
    }

    @PostMapping("/api/account")
    ResponseEntity<Me> register(@RequestBody Credentials given, HttpServletRequest request) {
        return enter(accounts.register(given.name(), given.password()), request);
    }

    @PostMapping("/api/session")
    ResponseEntity<Me> signIn(@RequestBody Credentials given, HttpServletRequest request) {
        return enter(accounts.signIn(given.name(), given.password()), request);
    }

    @DeleteMapping("/api/session")
    ResponseEntity<Void> signOut(@CookieValue(name = COOKIE, defaultValue = "") String token,
        HttpServletRequest request) {
        accounts.close(token);
        return leave(request);
    }

    /** Ends all other sessions; this browser gets a new one. */
    @PutMapping("/api/account/password")
    ResponseEntity<Me> changePassword(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody NewPassword given, HttpServletRequest request) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.confirm(account, given.password());
        accounts.setPassword(account.id(), given.newPassword());
        return enter(account, request);
    }

    @PostMapping("/api/account/admin")
    ResponseEntity<Me> becomeAdmin(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody Code given) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.becomeAdmin(account, given.code());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(Me.of(new Account(account.id(), account.name(), Role.ADMIN)));
    }

    @PostMapping("/api/account/delete")
    ResponseEntity<Void> delete(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody Credentials given, HttpServletRequest request) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.confirm(account, given.password());
        accounts.delete(account.id());
        village.disconnect(account.id());
        return leave(request);
    }

    private ResponseEntity<Me> enter(Account account, HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .header(HttpHeaders.SET_COOKIE, cookie(accounts.open(account), Accounts.SESSION, request))
            .body(Me.of(account));
    }

    private static ResponseEntity<Void> leave(HttpServletRequest request) {
        return ResponseEntity.noContent()
            .header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO, request)).build();
    }

    private static String cookie(String token, Duration age, HttpServletRequest request) {
        // The proxy in front ends TLS and says so. Without TLS, browsers drop secure cookies.
        String protocol = request.getHeader("X-Forwarded-Proto");
        boolean secure = request.isSecure() || protocol != null && protocol.startsWith("https");
        return ResponseCookie.from(COOKIE, token).path("/api").httpOnly(true).secure(secure)
            .sameSite("Strict").maxAge(age).build().toString();
    }
}
