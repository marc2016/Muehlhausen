package app.muehlhausen;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.text.Normalizer;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/** Knows the players' accounts and who is signed in. */
@Component
class Accounts {

    /** Each role may do what those before it may. */
    enum Role {
        PLAYER, MODERATOR, ADMIN;

        static Role of(String name) {
            return valueOf(name.toUpperCase(Locale.ROOT));
        }

        String text() {
            return name().toLowerCase(Locale.ROOT);
        }
    }

    record Account(long id, String name, Role role) {
    }

    private record Login(Account account, String hash, boolean blocked) {
    }

    /** From where somebody enters a password. */
    private enum From {
        KNOWN_BROWSER, SESSION, ELSEWHERE
    }

    private record Attempts(long account, From from) {
    }

    /** How long a browser stays signed in after the last visit. */
    static final Duration SESSION = Duration.ofDays(90);
    private static final Pattern NAME =
        Pattern.compile("(?=.{3,20}$)[\\p{IsLatin}\\p{Nd}]+(?:[ _.-][\\p{IsLatin}\\p{Nd}]+)*\\.?");
    private static final int MIN_PASSWORD = 8;
    /** The hash ignores what comes after this many bytes. */
    private static final int MAX_PASSWORD_BYTES = 72;

    private final JdbcClient database;
    private final AdminCode adminCode;
    private final int maxAccounts;
    private final AdminLog log;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    /** Compared for unknown names, so that they take as long as known ones. */
    private final String nobody = encoder.encode(Secrets.random(20));
    /** Hashing is slow on purpose; it must not take the whole machine. */
    private final Semaphore hashing = new Semaphore(Math.max(2, Runtime.getRuntime().availableProcessors() / 2));
    /**
     * Counted for each account, and there apart for browsers that know the account, for
     * whoever is signed in and for all others, so that strangers cannot shut its player out.
     */
    private final Throttle wrongPasswords = new Throttle(10, Duration.ofMinutes(15));
    private final Throttle wrongCodes = new Throttle(10, Duration.ofMinutes(15));
    private final Throttle registrations = new Throttle(100, Duration.ofHours(1));

    Accounts(JdbcClient database, AdminCode adminCode, AdminLog log,
        @Value("${muehlhausen.max-accounts}") int maxAccounts) {
        this.log = log;
        this.database = database;
        this.adminCode = adminCode;
        this.maxAccounts = maxAccounts;
    }

    int maxAccounts() {
        return maxAccounts;
    }

    boolean isRegistrationOpen() {
        return database.sql("select registration_open from setting").query(Boolean.class).single();
    }

    /** Gives the player Taler and returns how many they were ever given. */
    long give(long id, int coins) {
        return database.sql("update account set gifted = gifted + ? where id = ? returning gifted").param(coins)
            .param(id).query(Long.class).optional()
            .orElseThrow(() -> new Refusal(HttpStatus.NOT_FOUND, "unknown"));
    }

    /** How many Taler the player was ever given. */
    long gifted(long id) {
        return database.sql("select gifted from account where id = ?").param(id).query(Long.class).optional().orElse(0L);
    }

    void setRegistrationOpen(boolean open) {
        database.sql("update setting set registration_open = ?").param(open).update();
    }

    Account register(String givenName, String password) {
        String name = checkedName(givenName);
        checkNew(password);
        if (!isRegistrationOpen()) {
            throw new Refusal(HttpStatus.FORBIDDEN, "closed");
        }
        registrations.check("");
        String hash = hashed(() -> encoder.encode(password));
        Optional<Long> id = database.sql("""
            insert into account (name, name_key, password_hash)
            select :name, :key, :hash where (select count(*) from account) < :max
            on conflict (name_key) do nothing returning id
            """)
            .param("name", name).param("key", key(name)).param("hash", hash).param("max", maxAccounts)
            .query(Long.class).optional();
        if (id.isEmpty()) {
            boolean taken = find(name).isPresent();
            throw new Refusal(taken ? HttpStatus.CONFLICT : HttpStatus.INSUFFICIENT_STORAGE, taken ? "taken" : "full");
        }
        registrations.count("");
        return new Account(id.get(), name, Role.PLAYER);
    }

    /** With the name or the mail address. The browser may show that it knows the account. */
    Account signIn(String who, String password, String browser) {
        Optional<Login> login = find(who == null ? "" : who);
        if (login.isEmpty()) {
            matches(password, nobody);
            throw new Refusal(HttpStatus.UNAUTHORIZED, "wrong");
        }
        verify(login.get(), password, isKnown(login.get(), browser) ? From.KNOWN_BROWSER : From.ELSEWHERE);
        if (login.get().blocked()) {
            throw new Refusal(HttpStatus.FORBIDDEN, "blocked");
        }
        return login.get().account();
    }

    /** Refuses unless this is the account's password. */
    void confirm(Account account, String password) {
        verify(login(account), password, From.SESSION);
    }

    /**
     * What a browser keeps to show later that somebody has signed in to this account there.
     * It does not sign anybody in, and it is worth nothing after a new password.
     */
    String knownBrowser(Account account) {
        return knownBrowser(login(account));
    }

    /** The hash of the password holds a random salt that never leaves the server. */
    private static String knownBrowser(Login login) {
        return Secrets.sign("browser " + login.account().id(), login.hash());
    }

    private static boolean isKnown(Login login, String browser) {
        return browser != null && MessageDigest.isEqual(knownBrowser(login).getBytes(StandardCharsets.UTF_8),
            browser.getBytes(StandardCharsets.UTF_8));
    }

    private Login login(Account account) {
        return find(account.name()).orElseThrow(() -> new Refusal(HttpStatus.UNAUTHORIZED, "signed-out"));
    }

    /** Begins a session and returns the secret that the browser keeps. */
    String open(Account account) {
        String token = Secrets.random(40);
        database.sql("insert into session (token_hash, account_id, expires_at) values (?, ?, now() + ? * interval '1 second')")
            .param(Secrets.hash(token)).param(account.id()).param(SESSION.toSeconds()).update();
        return token;
    }

    Optional<Account> signedIn(String token) {
        if (token == null || token.isEmpty()) {
            return Optional.empty();
        }
        return database.sql("""
            select a.* from session s join account a on a.id = s.account_id
            where s.token_hash = ? and s.expires_at > now() and not a.blocked
            """)
            .param(Secrets.hash(token)).query(Accounts::read).optional();
    }

    /** Refuses whoever is not signed in or has a lower role. */
    Account require(String token, Role role) {
        Account account = signedIn(token).orElseThrow(() -> new Refusal(HttpStatus.UNAUTHORIZED, "signed-out"));
        if (account.role().compareTo(role) < 0) {
            throw new Refusal(HttpStatus.FORBIDDEN, "role");
        }
        return account;
    }

    /** The player is back: the session begins to run anew. */
    void visit(Account account, String token) {
        database.sql("update account set seen_at = now() where id = ?").param(account.id()).update();
        database.sql("update session set expires_at = now() + ? * interval '1 second' where token_hash = ?")
            .param(SESSION.toSeconds()).param(Secrets.hash(token)).update();
    }

    void close(String token) {
        database.sql("delete from session where token_hash = ?").param(Secrets.hash(token)).update();
    }

    /** Ends all sessions. */
    void closeAll(long id) {
        database.sql("delete from session where account_id = ?").param(id).update();
    }

    /** Returns the name as it is kept. */
    String rename(long id, String givenName) {
        String name = checkedName(givenName);
        try {
            database.sql("update account set name = ?, name_key = ? where id = ?").param(name).param(key(name)).param(id)
                .update();
        } catch (DuplicateKeyException e) {
            throw new Refusal(HttpStatus.CONFLICT, "taken");
        }
        return name;
    }

    /** Sets a password and ends all sessions and all links that would set another. */
    void setPassword(long id, String password) {
        checkNew(password);
        String hash = hashed(() -> encoder.encode(password));
        database.sql("""
            with ended as (delete from session where account_id = :id),
                forgotten as (delete from link where account_id = :id and purpose = 'password')
            update account set password_hash = :hash where id = :id
            """)
            .param("id", id).param("hash", hash).update();
        for (From from : From.values()) {
            wrongPasswords.forget(new Attempts(id, from));
        }
    }

    void becomeAdmin(Account account, String code) {
        wrongCodes.check(account.id());
        if (!adminCode.matches(code)) {
            wrongCodes.count(account.id());
            log.player(account, "wrong-code", null);
            throw new Refusal(HttpStatus.FORBIDDEN, "wrong");
        }
        setRole(account.id(), Role.ADMIN);
    }

    void setRole(long id, Role role) {
        database.sql("update account set role = ? where id = ?").param(role.text()).param(id).update();
    }

    /** Blocking also ends all sessions. */
    void setBlocked(long id, boolean blocked) {
        database.sql("""
            with ended as (delete from session where account_id = :id and :blocked)
            update account set blocked = :blocked where id = :id
            """)
            .param("id", id).param("blocked", blocked).update();
    }

    /** The player may read the chat but not write for so long; 0 ends it. */
    void setMuted(long id, int minutes) {
        database.sql("update account set muted_until = case when :minutes > 0 then now() + :minutes * interval '1 minute' end where id = :id")
            .param("id", id).param("minutes", minutes).update();
    }

    /** Deletes the account with its game, its sessions and what the log knows of the player. */
    void delete(long id) {
        log.forget(id);
        database.sql("delete from account where id = ?").param(id).update();
    }

    @Scheduled(fixedRate = 1, timeUnit = TimeUnit.DAYS)
    void forgetOldSessions() {
        database.sql("delete from session where expires_at < now()").update();
    }

    static Account read(ResultSet row, int number) throws SQLException {
        return new Account(row.getLong("id"), row.getString("name"), Role.of(row.getString("role")));
    }

    static String key(String name) {
        return Normalizer.normalize(name.strip(), Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }

    /** Finds an account by its name or, since names have no @, by its address: first by a confirmed one. */
    private Optional<Login> find(String name) {
        // PostgreSQL knows no texts with this character.
        if (name.indexOf(0) >= 0) {
            return Optional.empty();
        }
        return database.sql(name.contains("@")
            ? "select * from account where lower(mail) = lower(?) order by mail_confirmed desc, id limit 1"
            : "select * from account where name_key = ?").param(name.contains("@") ? name.strip() : key(name))
            .query((row, number) ->
                new Login(read(row, number), row.getString("password_hash"), row.getBoolean("blocked")))
            .optional();
    }

    private void verify(Login login, String password, From from) {
        Attempts attempts = new Attempts(login.account().id(), from);
        wrongPasswords.check(attempts);
        if (!matches(password, login.hash())) {
            if (wrongPasswords.count(attempts)) {
                log.somebody("locked", login.account());
            }
            throw new Refusal(HttpStatus.UNAUTHORIZED, "wrong");
        }
        wrongPasswords.forget(attempts);
    }

    private boolean matches(String password, String hash) {
        // No account has a longer one, and the hash would only look at its beginning.
        String given = password == null || isTooLong(password) ? "" : password;
        return hashed(() -> encoder.matches(given, hash));
    }

    private static String checkedName(String given) {
        String name = Normalizer.normalize(given == null ? "" : given.strip(), Normalizer.Form.NFC);
        if (!NAME.matcher(name).matches()) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "name");
        }
        return name;
    }

    static void checkNew(String password) {
        if (password == null || password.length() < MIN_PASSWORD || isTooLong(password)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "password");
        }
    }

    private static boolean isTooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    private <T> T hashed(Supplier<T> work) {
        try {
            if (!hashing.tryAcquire(5, TimeUnit.SECONDS)) {
                throw new Refusal(HttpStatus.SERVICE_UNAVAILABLE, "busy");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Refusal(HttpStatus.SERVICE_UNAVAILABLE, "busy");
        }
        try {
            return work.get();
        } finally {
            hashing.release();
        }
    }
}
