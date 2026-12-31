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
    /** Stays after signing out, so that others who guess passwords cannot shut a player out of this browser. */
    static final String BROWSER = "muehlhausen-browser";
    private static final Duration BROWSER_KNOWN = Duration.ofDays(365);

    /** Accounts from before may have no address yet. The game then asks for one. */
    record Me(long id, String name, String role, boolean hasAddress) {
    }

    /** Who is signed in, if anybody, whether new players may register, and whether there are mails. */
    record State(Me account, boolean registration, boolean mail) {
    }

    record Credentials(String name, String password) {
    }

    /** The name is the nickname. The news may be missing. */
    record NewAccount(String name, String password, String address, Boolean news) {
    }

    /** Whoever has no address yet needs no password to give one. */
    record NewAddress(String password, String address) {
    }

    record News(boolean news) {
    }

    record Forgotten(String who) {
    }

    record Token(String token, String password) {
    }

    record Name(String name) {
    }

    record Address(String address) {
    }

    record NewPassword(String password, String newPassword) {
    }

    record Code(String code) {
    }

    private final Accounts accounts;
    private final Village village;
    private final Addresses addresses;
    private final Mailer mailer;
    private final AdminLog log;

    AccountController(Accounts accounts, Village village, Addresses addresses, Mailer mailer, AdminLog log) {
        this.accounts = accounts;
        this.village = village;
        this.addresses = addresses;
        this.mailer = mailer;
        this.log = log;
    }

    @GetMapping("/api/account")
    ResponseEntity<State> state(@CookieValue(name = COOKIE, defaultValue = "") String token,
        HttpServletRequest request) {
        Optional<Account> account = accounts.signedIn(token);
        var answer = ResponseEntity.ok().cacheControl(CacheControl.noStore());
        account.ifPresent(player -> {
            accounts.visit(player, token);
            answer.header(HttpHeaders.SET_COOKIE, cookie(COOKIE, token, Accounts.SESSION, request),
                known(player, request));
        });
        return answer.body(new State(account.map(this::me).orElse(null), accounts.isRegistrationOpen(),
            mailer.isReady()));
    }

    @PostMapping("/api/account")
    ResponseEntity<Me> register(@RequestBody NewAccount given, HttpServletRequest request) {
        Addresses.checked(given.address());
        Account account = accounts.register(given.name(), given.password());
        addresses.setNews(account, Boolean.TRUE.equals(given.news()));
        try {
            addresses.change(account, given.address());
        } catch (Refusal tooOften) {
            // The address is noted. The player can have the link sent later.
        }
        log.player(account, "register", null);
        return enter(account, request);
    }

    @GetMapping("/api/account/address")
    ResponseEntity<Addresses.Contact> address(@CookieValue(name = COOKIE, defaultValue = "") String token) {
        return contact(accounts.require(token, Role.PLAYER));
    }

    @PutMapping("/api/account/address")
    ResponseEntity<Addresses.Contact> changeAddress(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody NewAddress given) {
        Account account = accounts.require(token, Role.PLAYER);
        if (addresses.of(account).address() != null) {
            accounts.confirm(account, given.password());
        }
        addresses.change(account, given.address());
        log.player(account, "address", null);
        return contact(account);
    }

    @PutMapping("/api/account/news")
    ResponseEntity<Addresses.Contact> setNews(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody News given) {
        Account account = accounts.require(token, Role.PLAYER);
        addresses.setNews(account, given.news());
        return contact(account);
    }

    /** These four are for links in mails, so nobody has to be signed in. */
    @PostMapping("/api/account/address/confirm")
    ResponseEntity<Address> confirmAddress(@RequestBody Token given) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(new Address(addresses.confirm(given.token())));
    }

    @PostMapping("/api/account/news/end")
    ResponseEntity<Void> endNews(@RequestBody Token given) {
        addresses.endNews(given.token());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/account/forgotten")
    ResponseEntity<Void> forgotten(@RequestBody Forgotten given) {
        addresses.forgotten(given.who());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/account/reset")
    ResponseEntity<Name> reset(@RequestBody Token given) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(new Name(addresses.reset(given.token(), given.password())));
    }

    @PostMapping("/api/session")
    ResponseEntity<Me> signIn(@RequestBody Credentials given,
        @CookieValue(name = BROWSER, defaultValue = "") String browser, HttpServletRequest request) {
        Account account = accounts.signIn(given.name(), given.password(), browser);
        log.player(account, "sign-in", null);
        return enter(account, request);
    }

    @DeleteMapping("/api/session")
    ResponseEntity<Void> signOut(@CookieValue(name = COOKIE, defaultValue = "") String token,
        HttpServletRequest request) {
        accounts.signedIn(token).ifPresent(account -> log.player(account, "leave", null));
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
        village.disconnectOthers(account.id(), token);
        log.player(account, "new-password", null);
        return enter(account, request);
    }

    @PostMapping("/api/account/admin")
    ResponseEntity<Me> becomeAdmin(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody Code given) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.becomeAdmin(account, given.code());
        log.add(account, "code", null, null);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(me(new Account(account.id(), account.name(), Role.ADMIN)));
    }

    @PostMapping("/api/account/delete")
    ResponseEntity<Void> delete(@CookieValue(name = COOKIE, defaultValue = "") String token,
        @RequestBody Credentials given, HttpServletRequest request) {
        Account account = accounts.require(token, Role.PLAYER);
        accounts.confirm(account, given.password());
        accounts.delete(account.id());
        village.disconnect(account.id());
        log.somebody("gone", null);
        return leave(request);
    }

    private Me me(Account account) {
        return new Me(account.id(), account.name(), account.role().text(), addresses.of(account).address() != null);
    }

    private ResponseEntity<Addresses.Contact> contact(Account account) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(addresses.of(account));
    }

    ResponseEntity<Me> enter(Account account, HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .header(HttpHeaders.SET_COOKIE, cookie(COOKIE, accounts.open(account), Accounts.SESSION, request),
                known(account, request))
            .body(me(account));
    }

    private static ResponseEntity<Void> leave(HttpServletRequest request) {
        return ResponseEntity.noContent()
            .header(HttpHeaders.SET_COOKIE, cookie(COOKIE, "", Duration.ZERO, request)).build();
    }

    private String known(Account account, HttpServletRequest request) {
        return cookie(BROWSER, accounts.knownBrowser(account), BROWSER_KNOWN, request);
    }

    private static String cookie(String name, String value, Duration age, HttpServletRequest request) {
        // The proxy in front ends TLS and says so. Without TLS, browsers drop secure cookies.
        String protocol = request.getHeader("X-Forwarded-Proto");
        boolean secure = request.isSecure() || protocol != null && protocol.startsWith("https");
        return ResponseCookie.from(name, value).path("/api").httpOnly(true).secure(secure)
            .sameSite("Strict").maxAge(age).build().toString();
    }
}
