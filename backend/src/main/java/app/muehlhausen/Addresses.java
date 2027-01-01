package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Mailer.Link;
import app.muehlhausen.Mailer.Mail;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Knows the players' mail addresses, and lets whoever forgot their password in again. */
@Component
class Addresses {

    /**
     * The player's address and whether its link was opened; another one that shall replace
     * it and still has to be confirmed; and whether the player wants news.
     */
    record Contact(String address, boolean confirmed, String pending, boolean news) {
    }

    private record Recipient(Account account, String address) {
    }

    private static final Pattern ADDRESS =
        Pattern.compile("(?=.{6,254}$)[^\\s\\p{Cntrl}@<>\"(),:;\\\\\\[\\]]{1,64}@[\\p{L}\\p{Nd}-]+(\\.[\\p{L}\\p{Nd}-]+)*\\.[\\p{L}\\p{Nd}-]{2,}");
    private static final Duration FOR_PASSWORD = Duration.ofHours(1);
    private static final Duration FOR_ADDRESS = Duration.ofDays(2);
    private static final String NOTE = "Diese Mail kommt vom Spiel Mühlhausen. Antworten liest niemand.";

    private final JdbcClient database;
    private final TransactionTemplate transaction;
    private final Accounts accounts;
    private final Mailer mailer;
    private final Village village;
    private final AdminLog log;
    private final Throttle passwordMails = new Throttle(3, Duration.ofHours(1));
    private final Throttle addressMails = new Throttle(3, Duration.ofHours(1));

    Addresses(JdbcClient database, TransactionTemplate transaction, Accounts accounts, Mailer mailer, Village village,
        AdminLog log) {
        this.log = log;
        this.database = database;
        this.transaction = transaction;
        this.accounts = accounts;
        this.mailer = mailer;
        this.village = village;
    }

    /** Refuses what cannot be an address. */
    static String checked(String given) {
        String address = given == null ? "" : given.strip();
        if (!ADDRESS.matcher(address).matches()) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "address");
        }
        return address;
    }

    Contact of(Account account) {
        return database.sql("""
            select mail, mail_confirmed, news, (select address from link where account_id = a.id
                and purpose = 'address' and expires_at > now() and mail_confirmed limit 1) as pending
            from account a where id = ?
            """).param(account.id())
            .query((row, number) -> new Contact(row.getString("mail"), row.getBoolean("mail_confirmed"),
                row.getString("pending"), row.getBoolean("news")))
            .single();
    }

    void setNews(Account account, boolean news) {
        database.sql("update account set news = ? where id = ?").param(news).param(account.id()).update();
    }

    /**
     * Notes the address and sends a link to it. A confirmed one counts until the link to
     * the new one is opened. Without a mail server the address waits unconfirmed.
     */
    void change(Account account, String given) {
        String address = checked(given);
        if (of(account).confirmed()) {
            mailer.requireReady();
        } else {
            database.sql("update account set mail = ? where id = ? and not mail_confirmed")
                .param(address).param(account.id()).update();
        }
        if (!mailer.isReady()) {
            return;
        }
        // One who writes to foreign addresses is stopped by either of them.
        List<Object> keys = List.of(account.id(), address.toLowerCase(Locale.ROOT));
        keys.forEach(addressMails::check);
        keys.forEach(addressMails::count);
        forget(account.id(), "address");
        String token = link(account.id(), "address", address, FOR_ADDRESS);
        mailer.soon(() -> mailer.send(new Mail(address, "Bestätige deine Adresse für Mühlhausen",
            """
            Hallo %s,

            schön, dass du in Mühlhausen dabei bist! Diese Adresse wurde bei deinem Konto eingetragen. \
            Bestätige sie, dann kannst du dir damit ein neues Passwort setzen, falls du deins vergisst.

            Der Link gilt zwei Tage. Kennst du das Spiel nicht, dann lösche diese Mail einfach."""
                .formatted(account.name()),
            new Link("Adresse bestätigen", mailer.link("adresse", token)), NOTE, null)));
    }

    /** Somebody opened the link, so the address is theirs. */
    String confirm(String token) {
        return transaction.execute(status -> {
            var found = database.sql("""
                delete from link where token_hash = ? and purpose = 'address' and expires_at > now()
                returning account_id, address
                """).param(hash(token))
                .query((row, number) -> new Recipient(new Account(row.getLong(1), "", null), row.getString(2))).optional()
                .orElseThrow(() -> new Refusal(HttpStatus.GONE, "link"));
            long id = found.account().id();
            // Whoever reads the former address must not get in any more.
            forget(id, "password");
            try {
                database.sql("update account set mail = ?, mail_confirmed = true where id = ?")
                    .param(found.address()).param(id).update();
            } catch (DuplicateKeyException e) {
                throw new Refusal(HttpStatus.CONFLICT, "address-taken");
            }
            log.player(found.account(), "confirmed", null);
            return found.address();
        });
    }

    /**
     * Sends a link to whoever has this name or this address. Nobody learns whether there
     * is such an account, not even from the time it takes.
     */
    void forgotten(String who) {
        mailer.requireReady();
        String given = who == null ? "" : who.replace("\0", "").strip();
        if (given.isEmpty() || given.length() > 254) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "who");
        }
        boolean isAddress = given.contains("@");
        mailer.soon(() -> database.sql("select * from account where not blocked and mail_confirmed and "
                + (isAddress ? "lower(mail) = lower(?)" : "name_key = ?"))
            .param(isAddress ? given : Accounts.key(given))
            .query((row, number) -> new Recipient(Accounts.read(row, number), row.getString("mail"))).optional()
            .ifPresent(this::sendPasswordLink));
    }

    /** Sends a link to this player because an admin wants that. */
    void sendPasswordLink(Account account) {
        mailer.requireReady();
        Contact contact = of(account);
        if (!contact.confirmed()) {
            throw new Refusal(HttpStatus.CONFLICT, "no-address");
        }
        mailer.soon(() -> mail(new Recipient(account, contact.address())));
    }

    private void sendPasswordLink(Recipient to) {
        try {
            passwordMails.check(to.account().id());
        } catch (Refusal tooOften) {
            return;
        }
        passwordMails.count(to.account().id());
        log.somebody("forgotten", to.account());
        mail(to);
    }

    private void mail(Recipient to) {
        String token = link(to.account().id(), "password", null, FOR_PASSWORD);
        mailer.send(new Mail(to.address(), "Neues Passwort für Mühlhausen",
            """
            Hallo %1$s,

            für dein Konto „%1$s“ in Mühlhausen soll ein neues Passwort gesetzt werden. \
            Das geht über diesen Link, einmal und eine Stunde lang.

            Hast du das nicht gewollt, dann lösche diese Mail. Dein Passwort bleibt, wie es ist."""
                .formatted(to.account().name()),
            new Link("Neues Passwort setzen", mailer.link("passwort", token)), NOTE, null));
    }

    /** Sets the password with the link from a mail, and returns the name of the account. */
    String reset(String token, String password) {
        // The link stays good when the password is not.
        Accounts.checkNew(password);
        Account account = transaction.execute(status -> {
            Account found = database.sql("""
                with used as (delete from link where token_hash = ? and purpose = 'password' and expires_at > now()
                    returning account_id)
                select a.* from account a join used on used.account_id = a.id where not a.blocked
                """).param(hash(token)).query(Accounts::read).optional()
                .orElseThrow(() -> new Refusal(HttpStatus.GONE, "link"));
            accounts.setPassword(found.id(), password);
            return found;
        });
        village.disconnect(account.id());
        log.player(account, "reset", null);
        return account.name();
    }

    /** Ends the news with the key that stands in them. */
    void endNews(String key) {
        int ended = database.sql("update account set news = false where news_key = ?")
            .param(key == null ? "" : key.replace("\0", "")).update();
        if (ended == 0) {
            throw new Refusal(HttpStatus.GONE, "link");
        }
    }

    @Scheduled(fixedRate = 1, timeUnit = TimeUnit.DAYS)
    void forgetOldLinks() {
        database.sql("delete from link where expires_at < now()").update();
    }

    private String link(long account, String purpose, String address, Duration time) {
        String token = Secrets.random(40);
        database.sql("""
            insert into link (token_hash, account_id, purpose, address, expires_at)
            values (?, ?, ?, ?, now() + ? * interval '1 second')
            """)
            .param(Secrets.hash(token)).param(account).param(purpose).param(address).param(time.toSeconds()).update();
        return token;
    }

    private void forget(long account, String purpose) {
        database.sql("delete from link where account_id = ? and purpose = ?").param(account).param(purpose).update();
    }

    private static String hash(String token) {
        return Secrets.hash(token == null ? "" : token);
    }
}
