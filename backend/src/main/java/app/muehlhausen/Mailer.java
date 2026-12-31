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
import org.springframework.mail.MailException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Sends mails through the mail server that is set for this server, if there is one. */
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

    private final Settings settings;
    private final String publicUrl;
    private final InternetAddress from;
    private final List<String> missing = new ArrayList<>();
    private final JavaMailSenderImpl sender = new JavaMailSenderImpl();
    /** One after the other. A flood is dropped instead of filling the memory. */
    private final ThreadPoolExecutor soon = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(500), Thread.ofPlatform().name("mail").daemon().factory());
    private volatile Failure lastFailure;

    Mailer(Settings settings) {
        this.settings = settings;
        publicUrl = settings.publicUrl().strip().replaceAll("/+$", "");
        from = parse(settings.from().isBlank() ? settings.user() : settings.from());
        if (!publicUrl.matches("https?://[^\\s/?#]+(/[^\\s?#]*)?")) {
            missing.add("MUEHLHAUSEN_PUBLIC_URL");
        }
        if (settings.host().isBlank()) {
            missing.add("MUEHLHAUSEN_MAIL_HOST");
        }
        if (from == null) {
            missing.add("MUEHLHAUSEN_MAIL_FROM");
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

    boolean isReady() {
        return missing.isEmpty();
    }

    void requireReady() {
        if (!isReady()) {
            throw new Refusal(HttpStatus.CONFLICT, "no-mail");
        }
    }

    /** The settings that are missing or make no sense. */
    List<String> missing() {
        return List.copyOf(missing);
    }

    String host() {
        return settings.host().isBlank() ? null : settings.host() + ":" + settings.port();
    }

    String from() {
        return from == null ? null : from.getPersonal() + " <" + from.getAddress() + ">";
    }

    String publicUrl() {
        return publicUrl;
    }

    Failure lastFailure() {
        return lastFailure;
    }

    /** The page for links in mails. What stands behind # stays in the browser. */
    String link(String purpose, String token) {
        return publicUrl + "/konto/#" + purpose + "=" + token;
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
        try {
            sender.send(message(mail));
        } catch (MailException e) {
            lastFailure = new Failure(Instant.now(), reason(e));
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

    private MimeMessage message(Mail mail) {
        MimeMessage message = sender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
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
