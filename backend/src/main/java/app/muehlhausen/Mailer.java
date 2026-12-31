package app.muehlhausen;

import jakarta.annotation.PreDestroy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.MailException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Sends mails through the mail server that an admin or the machine sets, if there is one. */
@Component
@EnableConfigurationProperties(Mailer.Settings.class)
class Mailer {

    /** Everything may be empty; then there are no mails. */
    @ConfigurationProperties("muehlhausen.mail")
    record Settings(String publicUrl, String host, int port, boolean tls, String user, String password, String from) {
    }

    /** A mail in plain words. The link becomes a button, and the note stands small at the end. */
    record Mail(String to, String subject, String text, Link link, String note, Link end) {
    }

    record Link(String label, String url) {
    }

    record Failure(Instant at, String error) {
    }

    private static final Logger log = LoggerFactory.getLogger(Mailer.class);
    private static final int IMPLICIT_TLS_PORT = 465;
    private static final String TIMEOUT_MILLIS = "8000";

    private final JdbcClient database;
    private final Settings machine;
    /** Replaced as a whole, so that a mail never goes out with half of the new settings. */
    private volatile Setup setup;
    /** One after the other. A flood is dropped instead of filling the memory. */
    private final ThreadPoolExecutor soon = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(500), Thread.ofPlatform().name("mail").daemon().factory());
    private volatile Failure lastFailure;

    Mailer(Settings machine, JdbcClient database) {
        this.machine = machine;
        this.database = database;
        setup = stored().map(it -> new Setup(it, true)).orElseGet(() -> new Setup(machine, false));
    }

    /** The settings, and all that follows from them. */
    private static class Setup {

        final Settings settings;
        final boolean stored;
        final String publicUrl;
        final InternetAddress from;
        final List<String> missing = new ArrayList<>();
        final JavaMailSenderImpl sender = new JavaMailSenderImpl();

        Setup(Settings settings, boolean stored) {
            this.settings = settings;
            this.stored = stored;
            publicUrl = settings.publicUrl().strip().replaceAll("/+$", "");
            from = parse(settings.from().isBlank() ? settings.user() : settings.from());
            if (!publicUrl.matches("https?://[^\\s/?#]+(/[^\\s?#]*)?")) {
                missing.add("url");
            }
            if (settings.host().isBlank()) {
                missing.add("host");
            }
            if (from == null) {
                missing.add("from");
            }
            sender.setHost(settings.host().strip());
            sender.setPort(settings.port());
            sender.setDefaultEncoding(StandardCharsets.UTF_8.name());
            Properties properties = sender.getJavaMailProperties();
            if (!settings.user().isBlank()) {
                sender.setUsername(settings.user());
                sender.setPassword(settings.password());
                properties.setProperty("mail.smtp.auth", "true");
            }
            // Never sends the password or a link unencrypted, unless that is what was set.
            String secure = settings.port() == IMPLICIT_TLS_PORT ? "mail.smtp.ssl.enable" : "mail.smtp.starttls.required";
            properties.setProperty(secure, String.valueOf(settings.tls()));
            for (String step : List.of("connectiontimeout", "timeout", "writetimeout")) {
                properties.setProperty("mail.smtp." + step, TIMEOUT_MILLIS);
            }
        }
    }

    private Optional<Settings> stored() {
        return database.sql("select * from mail_setting")
            .query((row, number) -> new Settings(row.getString("public_url"), row.getString("host"),
                row.getInt("port"), row.getBoolean("tls"), row.getString("username"), row.getString("password"),
                row.getString("sender")))
            .optional();
    }

    /** The settings in use, which hold the password. */
    Settings settings() {
        return setup.settings;
    }

    /** Were they set by an admin, and not on the machine? */
    boolean isStored() {
        return setup.stored;
    }

    /** Uses other settings from now on. Without a password, the present one stays. */
    synchronized void change(Settings given) {
        Settings now = setup.settings;
        String user = line(given.user(), 254, "mail-user"), password = given.password() == null ? "" : given.password();
        Settings next = new Settings(line(given.publicUrl(), 500, "mail-url"), line(given.host(), 253, "mail-host"),
            given.port(), given.tls(), user, user.isEmpty() ? "" : password, line(given.from(), 320, "mail-from"));
        if (!next.host().matches("[\\p{L}\\p{Nd}_.:-]+")) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "mail-host");
        }
        if (next.port() < 1 || next.port() > 65535) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "mail-port");
        }
        if (password.length() > 500 || password.chars().anyMatch(Character::isISOControl)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "mail-password");
        }
        if (!user.isEmpty() && password.isEmpty()) {
            // Otherwise somebody could have the password sent to a server of their own.
            if (now.password().isEmpty() || !next.host().equalsIgnoreCase(now.host().strip())
                || !user.equals(now.user()) || now.tls() && !next.tls()) {
                throw new Refusal(HttpStatus.BAD_REQUEST, "mail-password-again");
            }
            next = new Settings(next.publicUrl(), next.host(), next.port(), next.tls(), user, now.password(), next.from());
        }
        Setup fresh = new Setup(next, true);
        if (!fresh.missing.isEmpty()) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "mail-" + fresh.missing.getFirst());
        }
        database.sql("""
            insert into mail_setting (public_url, host, port, tls, username, password, sender)
            values (:url, :host, :port, :tls, :user, :password, :from)
            on conflict (only_row) do update set public_url = excluded.public_url, host = excluded.host,
                port = excluded.port, tls = excluded.tls, username = excluded.username,
                password = excluded.password, sender = excluded.sender
            """).param("url", next.publicUrl()).param("host", next.host()).param("port", next.port())
            .param("tls", next.tls()).param("user", user).param("password", next.password())
            .param("from", next.from()).update();
        use(fresh);
    }

    /** Goes back to the settings of the machine. */
    synchronized void reset() {
        database.sql("delete from mail_setting").update();
        use(new Setup(machine, false));
    }

    private void use(Setup fresh) {
        setup = fresh;
        // It was about the former mail server.
        lastFailure = null;
    }

    private static String line(String given, int most, String error) {
        String text = given == null ? "" : given.strip();
        if (text.length() > most || text.chars().anyMatch(Character::isISOControl)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, error);
        }
        return text;
    }

    boolean isReady() {
        return setup.missing.isEmpty();
    }

    void requireReady() {
        if (!isReady()) {
            throw new Refusal(HttpStatus.CONFLICT, "no-mail");
        }
    }

    /** The settings that are missing or make no sense. */
    List<String> missing() {
        return List.copyOf(setup.missing);
    }

    String host() {
        Settings settings = setup.settings;
        return settings.host().isBlank() ? null : settings.host() + ":" + settings.port();
    }

    String from() {
        InternetAddress from = setup.from;
        return from == null ? null : from.getPersonal() + " <" + from.getAddress() + ">";
    }

    String publicUrl() {
        return setup.publicUrl;
    }

    Failure lastFailure() {
        return lastFailure;
    }

    /** The page for links in mails. What stands behind # stays in the browser. */
    String link(String purpose, String token) {
        return setup.publicUrl + "/konto/#" + purpose + "=" + token;
    }

    /** Does something with mails without letting anybody wait. */
    void soon(Runnable work) {
        try {
            soon.execute(() -> {
                try {
                    work.run();
                } catch (RuntimeException e) {
                    log.warn("A mail was not sent: {}", reason(e));
                }
            });
        } catch (RejectedExecutionException e) {
            log.warn("Too many mails at once, one was dropped");
        }
    }

    /** Sends the mail now. Throws a MailException when the mail server does not take it. */
    void send(Mail mail) {
        Setup now = setup;
        try {
            now.sender.send(message(now, mail));
        } catch (MailException e) {
            if (now == setup) {
                lastFailure = new Failure(Instant.now(), reason(e));
            }
            throw e;
        }
    }

    /** What the mail server or the network said, in one line. */
    static String reason(Throwable error) {
        Throwable cause = error;
        if (error instanceof MailSendException failed && failed.getMessageExceptions().length > 0) {
            cause = failed.getMessageExceptions()[0];
        }
        while (cause.getCause() != null) {
            cause = cause.getCause();
        }
        String text = (cause.getClass().getSimpleName() + ": " + cause.getMessage()).replaceAll("[\\s\\x00]+", " ").strip();
        return text.length() > 300 ? text.substring(0, 300) : text;
    }

    private MimeMessage message(Setup now, Mail mail) {
        MimeMessage message = now.sender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(now.from);
            helper.setTo(mail.to());
            helper.setSubject(mail.subject());
            helper.setText(plain(mail), html(mail));
            // Keeps "I am on holiday" away.
            message.setHeader("Auto-Submitted", "auto-generated");
            if (mail.end() != null) {
                message.setHeader("List-Unsubscribe", "<" + mail.end().url() + ">");
            }
        } catch (MessagingException e) {
            throw new MailPreparationException(e);
        }
        return message;
    }

    private static String plain(Mail mail) {
        StringBuilder text = new StringBuilder(mail.text());
        if (mail.link() != null) {
            text.append("\n\n").append(mail.link().label()).append(":\n").append(mail.link().url());
        }
        text.append("\n\n-- \n").append(mail.note());
        if (mail.end() != null) {
            text.append("\n").append(mail.end().label()).append(": ").append(mail.end().url());
        }
        return text.append("\n").toString();
    }

    private static String html(Mail mail) {
        String link = mail.link() == null ? "" : """
            <p style="margin:24px 0"><a href="%s" style="display:inline-block;padding:12px 20px;\
            background:#b8372a;color:#fff6dc;font-weight:bold;text-decoration:none">%s</a></p>
            """.formatted(escape(mail.link().url()), escape(mail.link().label()));
        String end = mail.end() == null ? "" : """
            <br><a href="%s" style="color:#6b3a17">%s</a>""".formatted(escape(mail.end().url()), escape(mail.end().label()));
        return """
            <!doctype html>
            <html lang="de"><body style="margin:0;padding:24px 12px;background:#f3e6c8;color:#3b2010;\
            font:16px/1.5 system-ui,sans-serif">
            <div style="max-width:560px;margin:0 auto;background:#fffaf0;border:3px solid #8a4b20">
            <div style="padding:14px 24px;background:#8a4b20;color:#fff6dc;font-weight:bold">Mühlhausen</div>
            <div style="padding:20px 24px"><div style="white-space:pre-line">%s</div>%s</div>
            <div style="padding:14px 24px;border-top:1px solid #e2cfa4;font-size:13px;color:#6b3a17">%s%s</div>
            </div></body></html>
            """.formatted(escape(mail.text()), link, escape(mail.note()), end);
    }

    private static String escape(String text) {
        return HtmlUtils.htmlEscape(text, StandardCharsets.UTF_8.name());
    }

    private static InternetAddress parse(String address) {
        try {
            InternetAddress parsed = new InternetAddress(address.strip(), true);
            return parsed.getAddress().contains("@") ? new InternetAddress(parsed.getAddress(),
                parsed.getPersonal() == null ? "Mühlhausen" : parsed.getPersonal(), StandardCharsets.UTF_8.name()) : null;
        } catch (AddressException | java.io.UnsupportedEncodingException e) {
            return null;
        }
    }

    @PreDestroy
    void stop() {
        soon.shutdown();
    }
}
