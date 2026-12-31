package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * What moderators and admins do with the accounts of others. Moderators block and mute players;
 * everything else is for admins. Nobody can change their own account here, so there is
 * always an admin left; only Taler they may give to themselves.
 */
@RestController
class UserController {

    /** Moderators do not see the address. A mute that is over may still stand here. */
    record User(long id, String name, String role, boolean blocked, Instant mutedUntil, Instant createdAt, Instant seenAt,
        String address, boolean confirmed, boolean news, boolean present, int devices, Instant savedAt,
        long gifted) {
    }

    record Users(long total, List<User> users) {
    }

    record Name(String name) {
    }

    record NewRole(String role) {
    }

    record Blocked(boolean blocked) {
    }

    /** For how long; 0 ends it. */
    record Muted(int minutes) {
    }

    record Gift(int coins) {
    }

    record Open(boolean open) {
    }

    record Password(String password) {
    }

    /** Whoever shall be silent for longer is blocked. */
    private static final int LONGEST_MUTE = 30 * 24 * 60;
    private static final int MOST_COINS = 10_000;
    private static final int PAGE = 50;
    private static final Map<String, String> ORDERS = Map.of(
        "name", "name_key", "new", "created_at desc, id desc", "seen", "seen_at desc, id desc");
    private static final Map<String, String> STATES = Map.of(
        "", "true", "blocked", "blocked", "muted", "muted_until > now()", "present", "id = any(:present)", "address", "mail_confirmed",
        "no-address", "not mail_confirmed");

    private final Accounts accounts;
    private final JdbcClient database;
    private final Village village;
    private final Addresses addresses;
    private final AdminLog log;

    UserController(Accounts accounts, JdbcClient database, Village village, Addresses addresses,
        AdminLog log) {
        this.accounts = accounts;
        this.database = database;
        this.village = village;
        this.addresses = addresses;
        this.log = log;
    }

    @GetMapping("/api/users")
    ResponseEntity<Users> list(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestParam(defaultValue = "") String search, @RequestParam(defaultValue = "") String role,
        @RequestParam(defaultValue = "") String state, @RequestParam(defaultValue = "name") String order,
        @RequestParam(defaultValue = "0") int from) {
        boolean isAdmin = accounts.require(token, Role.MODERATOR).role() == Role.ADMIN;
        if (!STATES.containsKey(state) || !ORDERS.containsKey(order) || !isAdmin && state.endsWith("address")) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "filter");
        }
        Set<Long> present = village.present();
        String where = " from account a where (position(:part in name_key) > 0"
            + (isAdmin ? " or position(:part in lower(mail)) > 0" : "") + ") and (:role = '' or role = :role) and "
            + STATES.get(state);
        Map<String, Object> values = Map.of("part", Accounts.key(search.replace("\0", "")), "role",
            role.replace("\0", ""), "present", present.toArray(Long[]::new));
        long total = database.sql("select count(*)" + where).params(values).query(Long.class).single();
        List<User> users = database.sql("""
            select *, (select count(*) from session where account_id = a.id and expires_at > now()) as devices,
                (select saved_at from account_game where account_id = a.id) as saved_at
            """ + where + " order by " + ORDERS.get(order) + " limit :count offset :from")
            .params(values).param("count", PAGE).param("from", Math.max(0, from))
            .query((row, number) -> new User(row.getLong("id"), row.getString("name"), row.getString("role"),
                row.getBoolean("blocked"), instant(row, "muted_until"),
                instant(row, "created_at"), instant(row, "seen_at"),
                isAdmin ? row.getString("mail") : null, isAdmin && row.getBoolean("mail_confirmed"),
                isAdmin && row.getBoolean("news"),
                present.contains(row.getLong("id")), row.getInt("devices"), instant(row, "saved_at"),
                isAdmin ? row.getLong("gifted") : 0))
            .list();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Users(total, users));
    }

    private static Instant instant(ResultSet row, String column) throws SQLException {
        OffsetDateTime at = row.getObject(column, OffsetDateTime.class);
        return at == null ? null : at.toInstant();
    }

    @PutMapping("/api/users/{id}/blocked")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void block(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody Blocked given) {
        Account self = moderator(token, id);
        accounts.setBlocked(id, given.blocked());
        log.add(self, given.blocked() ? "block" : "unblock", id, null);
        if (given.blocked()) {
            village.disconnect(id);
            village.hush(id);
        }
    }

    @PutMapping("/api/users/{id}/muted")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void mute(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody Muted given) {
        Account self = moderator(token, id);
        if (given.minutes() < 0 || given.minutes() > LONGEST_MUTE) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "minutes");
        }
        accounts.setMuted(id, given.minutes());
        if (given.minutes() == 0) {
            log.add(self, "unmute", id, null);
        } else {
            log.add(self, "mute", id, String.valueOf(given.minutes()));
            village.hush(id);
        }
    }

    @PutMapping("/api/users/{id}/role")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setRole(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody NewRole given) {
        Account self = accounts.require(token, Role.ADMIN);
        other(self, id);
        Role role;
        try {
            role = Role.of(given.role() == null ? "" : given.role());
        } catch (IllegalArgumentException e) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "role");
        }
        accounts.setRole(id, role);
        log.add(self, "role", id, role.text());
    }

    @PutMapping("/api/users/{id}/name")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void rename(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody Name given) {
        Account self = accounts.require(token, Role.ADMIN);
        other(self, id);
        village.rename(id, accounts.rename(id, given.name()));
        log.add(self, "name", id, null);
    }

    /** Gives a player Taler: at once if they are in the village, or else when they come next. */
    @PostMapping("/api/users/{id}/gifts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void give(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody Gift given) {
        Account self = accounts.require(token, Role.ADMIN);
        if (given.coins() < 1 || given.coins() > MOST_COINS) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "coins");
        }
        village.give(id, accounts.give(id, given.coins()));
        log.add(self, "gift", id, String.valueOf(given.coins()));
    }

    /** Signs the player out on all devices. */
    @DeleteMapping("/api/users/{id}/sessions")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        Account self = accounts.require(token, Role.ADMIN);
        other(self, id);
        accounts.closeAll(id);
        village.disconnect(id);
        log.add(self, "sign-out", id, null);
    }

    /** Sends the player a link for a new password. */
    @PostMapping("/api/users/{id}/password-link")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sendLink(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        Account self = accounts.require(token, Role.ADMIN);
        addresses.sendPasswordLink(other(self, id));
        log.add(self, "password-link", id, null);
    }

    /** Gives the account a random password, for somebody who forgot theirs. */
    @PutMapping("/api/users/{id}/password")
    ResponseEntity<Password> setPassword(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        Account self = accounts.require(token, Role.ADMIN);
        other(self, id);
        String password = Secrets.random(12);
        accounts.setPassword(id, password);
        village.disconnect(id);
        log.add(self, "password", id, null);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Password(password));
    }

    @DeleteMapping("/api/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        Account self = accounts.require(token, Role.ADMIN);
        other(self, id);
        accounts.delete(id);
        village.disconnect(id);
        log.add(self, "delete", null, null);
    }

    @PutMapping("/api/registration")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setRegistration(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Open given) {
        Account self = accounts.require(token, Role.ADMIN);
        accounts.setRegistrationOpen(given.open());
        log.add(self, given.open() ? "open" : "close", null, null);
    }

    /** Who acts on this account: moderators only on players, admins on everybody else. */
    private Account moderator(String token, long id) {
        Account self = accounts.require(token, Role.MODERATOR);
        if (other(self, id).role() != Role.PLAYER && self.role() != Role.ADMIN) {
            throw new Refusal(HttpStatus.FORBIDDEN, "role");
        }
        return self;
    }

    private Account other(Account self, long id) {
        if (self.id() == id) {
            throw new Refusal(HttpStatus.CONFLICT, "self");
        }
        return database.sql("select * from account where id = ?").param(id).query(Accounts::read).optional()
            .orElseThrow(() -> new Refusal(HttpStatus.NOT_FOUND, "unknown"));
    }
}
