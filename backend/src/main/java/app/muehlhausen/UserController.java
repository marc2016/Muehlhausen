package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * What moderators and admins do with the accounts of others. Moderators block players;
 * everything else is for admins. Nobody can change their own account here, so there is
 * always an admin left.
 */
@RestController
class UserController {

    record User(long id, String name, String role, boolean blocked, Instant createdAt, Instant seenAt) {
    }

    record Users(long total, List<User> users) {
    }

    record NewRole(String role) {
    }

    record Blocked(boolean blocked) {
    }

    record Open(boolean open) {
    }

    record Password(String password) {
    }

    private static final int PAGE = 50;

    private final Accounts accounts;
    private final JdbcClient database;
    private final Village village;

    UserController(Accounts accounts, JdbcClient database, Village village) {
        this.accounts = accounts;
        this.database = database;
        this.village = village;
    }

    @GetMapping("/api/users")
    ResponseEntity<Users> list(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestParam(defaultValue = "") String search, @RequestParam(defaultValue = "0") int from) {
        accounts.require(token, Role.MODERATOR);
        String part = Accounts.key(search.replace("\0", ""));
        long total = database.sql("select count(*) from account where position(? in name_key) > 0").param(part)
            .query(Long.class).single();
        List<User> users = database.sql("""
            select * from account where position(? in name_key) > 0 order by name_key limit ? offset ?
            """)
            .param(part).param(PAGE).param(Math.max(0, from))
            .query((row, number) -> new User(row.getLong("id"), row.getString("name"), row.getString("role"),
                row.getBoolean("blocked"), row.getObject("created_at", OffsetDateTime.class).toInstant(),
                row.getObject("seen_at", OffsetDateTime.class).toInstant()))
            .list();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Users(total, users));
    }

    @PutMapping("/api/users/{id}/blocked")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void block(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody Blocked given) {
        Account self = accounts.require(token, Role.MODERATOR);
        Account other = other(self, id);
        if (self.role() != Role.ADMIN && other.role() != Role.PLAYER) {
            throw new Refusal(HttpStatus.FORBIDDEN, "role");
        }
        accounts.setBlocked(id, given.blocked());
        if (given.blocked()) {
            village.disconnect(id);
        }
    }

    @PutMapping("/api/users/{id}/role")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setRole(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id, @RequestBody NewRole given) {
        other(accounts.require(token, Role.ADMIN), id);
        Role role;
        try {
            role = Role.of(given.role() == null ? "" : given.role());
        } catch (IllegalArgumentException e) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "role");
        }
        accounts.setRole(id, role);
    }

    /** Gives the account a random password, for somebody who forgot theirs. */
    @PutMapping("/api/users/{id}/password")
    ResponseEntity<Password> setPassword(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        other(accounts.require(token, Role.ADMIN), id);
        String password = Secrets.random(12);
        accounts.setPassword(id, password);
        village.disconnect(id);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Password(password));
    }

    @DeleteMapping("/api/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        other(accounts.require(token, Role.ADMIN), id);
        accounts.delete(id);
        village.disconnect(id);
    }

    @PutMapping("/api/registration")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setRegistration(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Open given) {
        accounts.require(token, Role.ADMIN);
        accounts.setRegistrationOpen(given.open());
    }

    private Account other(Account self, long id) {
        if (self.id() == id) {
            throw new Refusal(HttpStatus.CONFLICT, "self");
        }
        return database.sql("select * from account where id = ?").param(id).query(Accounts::read).optional()
            .orElseThrow(() -> new Refusal(HttpStatus.NOT_FOUND, "unknown"));
    }
}
