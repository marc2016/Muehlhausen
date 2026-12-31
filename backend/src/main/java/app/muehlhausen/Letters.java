package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Mailer.Link;
import app.muehlhausen.Mailer.Mail;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Sends what admins write to players: one mail for each of them, one after the other. */
@Component
class Letters {

    /** Who gets a letter, and what the database asks for them. */
    private static final Map<String, String> AUDIENCES = Map.of(
        "one", "id = :account",
        "news", "news",
        "all", "true");

    record Letter(long id, String subject, String text, String audience, String author, Instant at, int sent, int open,
        int failed) {
    }

    /** A mail that was not sent, or not yet. */
    record Trouble(String name, String state, String error) {
    }

    private record Delivery(long id, String subject, String text, String audience, int attempts, String name,
        String address, String newsKey, boolean wanted) {
    }

    private static final Logger log = LoggerFactory.getLogger(Letters.class);
    private static final int ATTEMPTS = 3;
    private static final int MINUTES_BETWEEN_ATTEMPTS = 5;
    private static final long PAUSE_MILLIS = 500;

    private final JdbcClient database;
    private final TransactionTemplate transaction;
    private final Mailer mailer;
    /** Not the scheduler of the village, which must not wait for a mail server. */
    private final ScheduledExecutorService postman =
        Executors.newSingleThreadScheduledExecutor(Thread.ofPlatform().name("letters").daemon().factory());

    Letters(JdbcClient database, TransactionTemplate transaction, Mailer mailer) {
        this.database = database;
        this.transaction = transaction;
        this.mailer = mailer;
    }

    @PostConstruct
    void start() {
        postman.scheduleWithFixedDelay(this::sendOpen, 10, 30, TimeUnit.SECONDS);
    }

    @PreDestroy
    void stop() {
        postman.shutdownNow();
    }

    /** How many players would get a letter. */
    int count(String audience) {
        return database.sql("select count(*) from account where not blocked and mail_confirmed and "
            + AUDIENCES.get(audience)).query(Integer.class).single();
    }

    long write(Account author, String subject, String text, String audience, Long account) {
        mailer.requireReady();
        String about = subject == null ? "" : subject.strip(), words = text == null ? "" : text.strip();
        if (about.isEmpty() || about.length() > 150 || about.chars().anyMatch(Character::isISOControl)
            || words.isEmpty() || words.length() > 10_000 || words.indexOf(0) >= 0
            || audience == null || !AUDIENCES.containsKey(audience)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "letter");
        }
        long id = transaction.execute(status -> {
            long letter = database.sql("""
                insert into letter (subject, text, audience, author_id) values (?, ?, ?, ?) returning id
                """).param(about).param(words).param(audience).param(author.id()).query(Long.class).single();
            var fill = database.sql("""
                insert into delivery (letter_id, account_id)
                select :letter, id from account where not blocked and mail_confirmed and
                """ + " " + AUDIENCES.get(audience)).param("letter", letter);
            if ("one".equals(audience)) {
                fill = fill.param("account", account);
            }
            if (fill.update() == 0) {
                throw new Refusal(HttpStatus.CONFLICT, "nobody");
            }
            return letter;
        });
        postman.execute(this::sendOpen);
        return id;
    }

    List<Letter> before(long id, int count) {
        return database.sql("""
            select l.*, a.name as author,
                (select count(*) from delivery d where d.letter_id = l.id and state = 'sent') as sent,
                (select count(*) from delivery d where d.letter_id = l.id and state = 'open') as open,
                (select count(*) from delivery d where d.letter_id = l.id and state = 'failed') as failed
            from letter l left join account a on a.id = l.author_id where l.id < ? order by l.id desc limit ?
            """).param(id).param(count)
            .query((row, number) -> new Letter(row.getLong("id"), row.getString("subject"), row.getString("text"),
                row.getString("audience"), row.getString("author"),
                row.getObject("created_at", OffsetDateTime.class).toInstant(),
                row.getInt("sent"), row.getInt("open"), row.getInt("failed")))
            .list();
    }

    List<Trouble> troubles(long letter) {
        return database.sql("""
            select a.name, d.state, d.error from delivery d join account a on a.id = d.account_id
            where d.letter_id = ? and d.state <> 'sent' order by d.state, a.name_key limit 100
            """).param(letter)
            .query((row, number) -> new Trouble(row.getString(1), row.getString(2), row.getString(3))).list();
    }

    /** Null if there is no such letter. */
    String subject(long letter) {
        return database.sql("select subject from letter where id = ?").param(letter).query(String.class).optional()
            .orElse(null);
    }

    /** Tries everything again that failed. */
    void retry(long letter) {
        mailer.requireReady();
        database.sql("""
            update delivery set state = 'open', attempts = 0, due_at = now(), error = null
            where letter_id = ? and state = 'failed'
            """).param(letter).update();
        postman.execute(this::sendOpen);
    }

    /** Sends all that is due, once there is a mail server. Only the postman does this, so nothing goes out twice. */
    private void sendOpen() {
        try {
            Optional<Delivery> next;
            while (!Thread.currentThread().isInterrupted() && mailer.isReady() && (next = next()).isPresent()) {
                send(next.get());
                Thread.sleep(PAUSE_MILLIS);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (RuntimeException e) {
            // The next round tries again.
            log.warn("Letters have to wait", e);
        }
    }

    private Optional<Delivery> next() {
        return database.sql("""
            select d.id, l.subject, l.text, l.audience, d.attempts, a.name, a.mail, a.news_key,
                not a.blocked and a.mail_confirmed and (l.audience <> 'news' or a.news) as wanted
            from delivery d join letter l on l.id = d.letter_id join account a on a.id = d.account_id
            where d.state = 'open' and d.due_at <= now() order by d.due_at, d.id limit 1
            """)
            .query((row, number) -> new Delivery(row.getLong("id"), row.getString("subject"), row.getString("text"),
                row.getString("audience"), row.getInt("attempts"), row.getString("name"), row.getString("mail"),
                row.getString("news_key"), row.getBoolean("wanted")))
            .optional();
    }

    private void send(Delivery it) {
        if (!it.wanted()) {
            // Blocked, without an address or without news since the letter was written.
            note(it, "failed", "unwanted", 0);
            return;
        }
        boolean isNews = "news".equals(it.audience());
        try {
            mailer.send(new Mail(it.address(), it.subject(), it.text().replace("{name}", it.name()), null,
                isNews ? "Du bekommst diese Mail, weil du Neuigkeiten aus Mühlhausen möchtest."
                    : "Du bekommst diese Mail, weil du ein Konto beim Spiel Mühlhausen hast.",
                isNews ? new Link("Keine Neuigkeiten mehr", mailer.link("neuigkeiten", it.newsKey())) : null));
            note(it, "sent", null, 0);
        } catch (MailException e) {
            boolean last = it.attempts() + 1 >= ATTEMPTS;
            note(it, last ? "failed" : "open", Mailer.reason(e), MINUTES_BETWEEN_ATTEMPTS);
        }
    }

    private void note(Delivery it, String state, String error, int minutes) {
        database.sql("""
            update delivery set state = :state, error = :error, attempts = attempts + 1,
                due_at = now() + :minutes * interval '1 minute',
                sent_at = case when :state = 'sent' then now() end
            where id = :id
            """).param("state", state).param("error", error).param("minutes", minutes).param("id", it.id()).update();
    }
}
