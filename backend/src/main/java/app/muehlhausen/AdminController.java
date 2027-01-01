package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import app.muehlhausen.Mailer.Mail;
import java.lang.management.ManagementFactory;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.boot.info.BuildProperties;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.MailException;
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

/** What the admin area shows beside the accounts: numbers, letters and the log. */
@RestController
class AdminController {

    record Day(String day, int accounts) {
    }

    record Overview(int accounts, int maxAccounts, int blocked, int newThisWeek, int seenToday, int seenThisWeek,
        int withAddress, int games, int present, int maxPlayers, boolean registration, boolean mail, int notes,
        String version, Instant startedAt, List<Day> days) {
    }

    record MailState(boolean ready, List<String> missing, String host, String from, String publicUrl,
        Mailer.Failure lastFailure, int news, int all, boolean stored, MailSettings settings) {
    }

    /** What the form shows. The password itself never leaves the server. */
    record MailSettings(String publicUrl, String host, int port, boolean tls, String user, boolean hasPassword,
        String from) {
    }

    record Draft(String subject, String text, String audience, Long account) {
    }

    record Test(String address) {
    }

    record Result(String error) {
    }

    private static final int PAGE = 50;
    private static final String TODAY = "date_trunc('day', now(), 'Europe/Berlin')";

    private final Accounts accounts;
    private final Mailer mailer;
    private final Letters letters;
    private final AdminLog log;
    private final Village village;
    private final JdbcClient database;
    private final BuildProperties build;
    private final Statistics statistics;

    AdminController(Accounts accounts, Mailer mailer, Letters letters, AdminLog log, Village village,
        JdbcClient database, BuildProperties build, Statistics statistics) {
        this.accounts = accounts;
        this.mailer = mailer;
        this.letters = letters;
        this.log = log;
        this.village = village;
        this.database = database;
        this.build = build;
        this.statistics = statistics;
    }

    @GetMapping("/api/admin/overview")
    ResponseEntity<Overview> overview(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        accounts.require(token, Role.MODERATOR);
        List<Day> days = database.sql("""
            select to_char(day, 'YYYY-MM-DD'), count(a.id)
            from generate_series((now() at time zone 'Europe/Berlin')::date - 29,
                (now() at time zone 'Europe/Berlin')::date, interval '1 day') day
            left join account a on (a.created_at at time zone 'Europe/Berlin')::date = day::date
            group by day order by day
            """).query((row, number) -> new Day(row.getString(1), row.getInt(2))).list();
        return answer(database.sql("""
            select count(*), count(*) filter (where blocked), count(*) filter (where created_at > now() - interval '7 days'),
                count(*) filter (where seen_at >= %s), count(*) filter (where seen_at > now() - interval '7 days'),
                count(*) filter (where mail_confirmed), (select count(*) from account_game), (select count(*) from note)
            from account
            """.formatted(TODAY))
            .query((row, number) -> new Overview(row.getInt(1), accounts.maxAccounts(), row.getInt(2), row.getInt(3),
                row.getInt(4), row.getInt(5), row.getInt(6), row.getInt(7), village.present().size(),
                village.maxPlayers(), accounts.isRegistrationOpen(), mailer.isReady(), row.getInt(8),
                build.getVersion(), Instant.ofEpochMilli(ManagementFactory.getRuntimeMXBean().getStartTime()), days))
            .single());
    }

    @GetMapping("/api/admin/statistics")
    ResponseEntity<Statistics.Report> statistics(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestParam(defaultValue = "month") String range) {
        accounts.require(token, Role.ADMIN);
        return answer(statistics.report(range, LocalDate.now(Visits.ZONE)));
    }

    @GetMapping("/api/admin/mail")
    ResponseEntity<MailState> mail(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        accounts.require(token, Role.ADMIN);
        return answer(mailState());
    }

    @PutMapping("/api/admin/mail")
    ResponseEntity<MailState> setMail(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Mailer.Settings given) {
        Account self = accounts.require(token, Role.ADMIN);
        mailer.change(given);
        log.add(self, "mail-server", null, mailer.host());
        return answer(mailState());
    }

    /** Goes back to what is set on the machine. */
    @DeleteMapping("/api/admin/mail")
    ResponseEntity<MailState> resetMail(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        Account self = accounts.require(token, Role.ADMIN);
        mailer.reset();
        log.add(self, "mail-server", null, null);
        return answer(mailState());
    }

    private MailState mailState() {
        Mailer.Settings now = mailer.settings();
        return new MailState(mailer.isReady(), mailer.missing(), mailer.host(), mailer.from(), mailer.publicUrl(),
            mailer.lastFailure(), letters.count("news"), letters.count("all"), mailer.isStored(),
            new MailSettings(now.publicUrl(), now.host(), now.port(), now.tls(), now.user(),
                !now.password().isEmpty(), now.from()));
    }

    /** Sends a mail at once and says what the mail server answered. */
    @PostMapping("/api/admin/mail/test")
    ResponseEntity<Result> test(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Test given) {
        Account self = accounts.require(token, Role.ADMIN);
        String address = Addresses.checked(given.address());
        mailer.requireReady();
        try {
            mailer.send(new Mail(address, "Testmail aus Mühlhausen",
                "Hallo,\n\nwenn du das liest, kann dein Server Mails verschicken.\n\nViele Grüße aus dem Dorf", null,
                "Diese Mail wurde im Admin-Bereich ausgelöst.", null));
            log.add(self, "test-mail", null, null);
            return answer(new Result(null));
        } catch (MailException e) {
            log.add(self, "test-mail", null, "failed");
            return answer(new Result(Mailer.reason(e)));
        }
    }

    @GetMapping("/api/admin/letters")
    ResponseEntity<List<Letters.Letter>> letters(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestParam(defaultValue = "" + Long.MAX_VALUE) long before) {
        accounts.require(token, Role.ADMIN);
        return answer(letters.before(before, PAGE));
    }

    @PostMapping("/api/admin/letters")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void write(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Draft draft) {
        Account self = accounts.require(token, Role.ADMIN);
        letters.write(self, draft.subject(), draft.text(), draft.audience(), draft.account());
        log.add(self, "letter", "one".equals(draft.audience()) ? draft.account() : null, draft.subject().strip());
    }

    @GetMapping("/api/admin/letters/{id}/troubles")
    ResponseEntity<List<Letters.Trouble>> troubles(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @PathVariable long id) {
        accounts.require(token, Role.ADMIN);
        return answer(letters.troubles(id));
    }

    @PostMapping("/api/admin/letters/{id}/retry")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void retry(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @PathVariable long id) {
        Account self = accounts.require(token, Role.ADMIN);
        letters.retry(id);
        log.add(self, "retry", null, letters.subject(id));
    }

    @GetMapping("/api/admin/log")
    ResponseEntity<List<AdminLog.Entry>> log(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestParam(defaultValue = "" + Long.MAX_VALUE) long before,
        @RequestParam(defaultValue = "") String area, @RequestParam(defaultValue = "") String search) {
        accounts.require(token, Role.ADMIN);
        return answer(log.before(before, area, search, PAGE));
    }

    private static <T> ResponseEntity<T> answer(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
