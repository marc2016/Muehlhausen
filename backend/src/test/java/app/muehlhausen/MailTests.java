package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.muehlhausen.Accounts.Role;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.MimeMessage;
import jakarta.servlet.http.Cookie;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = { "muehlhausen.mail.public-url=https://spiel.example/", "muehlhausen.mail.tls=false",
    "muehlhausen.mail.host=127.0.0.1", "muehlhausen.mail.from=post@spiel.example" })
@AutoConfigureMockMvc
class MailTests {

    private static final MailServer MAILS = new MailServer();
    private static final String PASSWORD = "geheim und lang";
    private static final Cookie NOBODY = new Cookie("other", "x");
    private static final String GONE = "$.error";

    @DynamicPropertySource
    static void port(DynamicPropertyRegistry registry) {
        registry.add("muehlhausen.mail.port", MAILS::port);
    }

    /** Each address gets only a few mails, so each account has another one. */
    private static int registered;

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    Addresses addresses;

    @Autowired
    Mailer mailer;

    @Autowired
    VillageTime time;

    @Autowired
    MockMvc server;

    @BeforeEach
    void empty() throws Exception {
        // A mail of the test before that is still on its way would be taken for one of this test.
        CompletableFuture<Void> sent = new CompletableFuture<>();
        mailer.soon(() -> sent.complete(null));
        sent.get(10, TimeUnit.SECONDS);
        database.sql("delete from account").update();
        database.sql("delete from letter").update();
        mailer.reset();
        accounts.setRegistrationOpen(true);
        MAILS.empty();
    }

    private ResultActions send(HttpMethod method, String path, Cookie session, String body) throws Exception {
        return server.perform(request(method, path).cookie(session)
            .contentType(MediaType.APPLICATION_JSON).content(body.replace('\'', '"')));
    }

    private ResultActions post(String path, String body) throws Exception {
        return send(HttpMethod.POST, path, NOBODY, body);
    }

    private ResultActions get(String path, Cookie session) throws Exception {
        return server.perform(request(HttpMethod.GET, path).cookie(session));
    }

    private Cookie register(String name) throws Exception {
        return post("/api/account", "{'name':'%s','password':'%s','address':'old%d@example.org'}".formatted(name, PASSWORD, ++registered)).andExpect(status().isOk())
            .andReturn().getResponse().getCookie(AccountController.COOKIE);
    }

    private long id(String name) {
        return database.sql("select id from account where name = ?").param(name).query(Long.class).single();
    }

    /** A player with a confirmed address. */
    private Cookie registerWithAddress(String name, boolean news) throws Exception {
        Cookie session = register(name);
        assertThat(MAILS.next()).isNotNull();
        database.sql("delete from link").update();
        database.sql("update account set mail = ?, mail_confirmed = true, news = ? where name = ?").param(name + "@example.org").param(news)
            .param(name).update();
        return session;
    }

    private Cookie admin() throws Exception {
        Cookie session = register("Chef");
        assertThat(MAILS.next()).isNotNull();
        accounts.setRole(id("Chef"), Role.ADMIN);
        return session;
    }

    private static String text(Part part, String type) throws Exception {
        if (part.isMimeType(type)) {
            return (String) part.getContent();
        }
        if (part.getContent() instanceof Multipart parts) {
            for (int i = 0; i < parts.getCount(); i++) {
                String found = text(parts.getBodyPart(i), type);
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }

    private static String token(MimeMessage mail, String purpose) throws Exception {
        assertThat(mail).isNotNull();
        String text = text(mail, "text/plain");
        Matcher link = Pattern.compile("https://spiel\\.example/konto/#" + purpose + "=(\\w+)").matcher(text);
        assertThat(link.find()).as(text).isTrue();
        assertThat(text(mail, "text/html")).contains(link.group());
        return link.group(1);
    }

    /** The picture with the logo that is part of the mail. */
    private static byte[] picture(Part part) throws Exception {
        if (part.isMimeType("image/jpeg")) {
            assertThat(part.getHeader("Content-ID")).containsExactly("<dorf>");
            assertThat(part.getDisposition()).isEqualTo(Part.INLINE);
            return part.getInputStream().readAllBytes();
        }
        if (part.getContent() instanceof Multipart parts) {
            for (int i = 0; i < parts.getCount(); i++) {
                byte[] found = picture(parts.getBodyPart(i));
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }

    private ResultActions signIn(String name, String password) throws Exception {
        return post("/api/session", "{'name':'%s','password':'%s'}".formatted(name, password));
    }

    @Test
    void anAddressCountsOnceItsLinkWasOpened() throws Exception {
        Cookie anna = post("/api/account", "{'name':'Anna','password':'" + PASSWORD
            + "','address':'anna1@example.org','news':true}").andExpect(status().isOk())
            .andReturn().getResponse().getCookie(AccountController.COOKIE);
        get("/api/account/address", anna).andExpect(jsonPath("$.confirmed").value(false))
            .andExpect(jsonPath("$.address").value("anna1@example.org")).andExpect(jsonPath("$.pending").isEmpty()).andExpect(jsonPath("$.news").value(true));
        MimeMessage mail = MAILS.next();
        String token = token(mail, "adresse");
        assertThat(mail.getAllRecipients()[0]).hasToString("anna1@example.org");
        assertThat(database.sql("select token_hash from link").query(String.class).single()).isNotEqualTo(token);

        post("/api/account/forgotten", "{'who':'Anna'}").andExpect(status().isNoContent());
        assertThat(MAILS.isSilent()).isTrue();

        post("/api/account/address/confirm", "{'token':'" + token + "'}").andExpect(status().isOk())
            .andExpect(jsonPath("$.address").value("anna1@example.org"));
        post("/api/account/address/confirm", "{'token':'" + token + "'}").andExpect(status().isGone());
        get("/api/account/address", anna).andExpect(jsonPath("$.address").value("anna1@example.org"))
            .andExpect(jsonPath("$.confirmed").value(true));
    }

    @Test
    void anAddressBelongsToOneAccountOnly() throws Exception {
        registerWithAddress("Anna", false);
        post("/api/account", "{'name':'Dieb','password':'ein anderes Wort','address':'anna@EXAMPLE.org'}")
            .andExpect(status().isOk());
        String token = token(MAILS.next(), "adresse");
        // The one who confirmed it signs in with it, not the one who claims it.
        signIn("anna@example.org", "ein anderes Wort").andExpect(status().isUnauthorized());
        signIn(" ANNA@example.org ", PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Anna"));
        post("/api/account/address/confirm", "{'token':'" + token + "'}").andExpect(status().isConflict())
            .andExpect(jsonPath("$.error").value("address-taken"));
    }

    @Test
    void accountsFromBeforeAreAskedForAnAddress() throws Exception {
        Cookie alt = register("Alt");
        assertThat(MAILS.next()).isNotNull();
        database.sql("update account set mail = null").update();
        get("/api/account", alt).andExpect(jsonPath("$.account.hasAddress").value(false));
        send(HttpMethod.PUT, "/api/account/address", alt, "{'address':'alt@example.org'}").andExpect(status().isOk())
            .andExpect(jsonPath("$.address").value("alt@example.org"));
        get("/api/account", alt).andExpect(jsonPath("$.account.hasAddress").value(true));
        send(HttpMethod.PUT, "/api/account/address", alt, "{'address':'fremd@example.org'}")
            .andExpect(status().isUnauthorized());
    }

    @Test
    void changingTheAddressNeedsThePassword() throws Exception {
        Cookie anna = registerWithAddress("Anna", true);
        send(HttpMethod.PUT, "/api/account/address", anna, "{'password':'falsch','address':'neu@example.org'}")
            .andExpect(status().isUnauthorized());
        send(HttpMethod.PUT, "/api/account/address", anna, "{'password':'" + PASSWORD + "','address':'neu@example.org'}")
            .andExpect(jsonPath("$.address").value("Anna@example.org"))
            .andExpect(jsonPath("$.pending").value("neu@example.org"));
        send(HttpMethod.PUT, "/api/account/address", anna, "{'password':'" + PASSWORD + "','address':''}")
            .andExpect(status().isBadRequest());
        post("/api/account/address/confirm", "{'token':'" + token(MAILS.next(), "adresse") + "'}")
            .andExpect(jsonPath("$.address").value("neu@example.org"));
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "anna", "anna@localhost", "a b@example.org", "a@example.org,b@example.org",
        "a@example.org\\nBcc: b@example.org", "<a@example.org>", "@example.org", "a@@example.org" })
    void unusableAddressesAreRefused(String address) throws Exception {
        post("/api/account", "{'name':'Anna','password':'" + PASSWORD + "','address':'" + address + "'}")
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("address"));
        assertThat(database.sql("select count(*) from account").query(Integer.class).single()).isZero();
    }

    @Test
    void aForgottenPasswordIsReplacedOnce() throws Exception {
        Cookie anna = registerWithAddress("Anna", false);
        post("/api/account/forgotten", "{'who':'ANNA@example.org'}").andExpect(status().isNoContent());
        String first = token(MAILS.next(), "passwort");
        post("/api/account/forgotten", "{'who':' anna '}").andExpect(status().isNoContent());
        String second = token(MAILS.next(), "passwort");

        post("/api/account/reset", "{'token':'" + second + "','password':'kurz'}").andExpect(status().isBadRequest());
        post("/api/account/reset", "{'token':'" + second + "','password':'neu und lang'}").andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Anna"));
        for (String used : new String[] { first, second, "" }) {
            post("/api/account/reset", "{'token':'" + used + "','password':'noch ein neues'}")
                .andExpect(status().isGone()).andExpect(jsonPath(GONE).value("link"));
        }
        get("/api/account", anna).andExpect(jsonPath("$.account").isEmpty());
        signIn("Anna", PASSWORD).andExpect(status().isUnauthorized());
        signIn("Anna", "neu und lang").andExpect(status().isOk());
    }

    @Test
    void anOldLinkDoesNothing() throws Exception {
        registerWithAddress("Anna", false);
        post("/api/account/forgotten", "{'who':'Anna'}");
        String token = token(MAILS.next(), "passwort");
        // A link of one kind is none of the other.
        post("/api/account/address/confirm", "{'token':'" + token + "'}").andExpect(status().isGone());
        database.sql("update link set expires_at = now() - interval '1 second'").update();
        post("/api/account/reset", "{'token':'" + token + "','password':'neu und lang'}").andExpect(status().isGone());
        addresses.forgetOldLinks();
        assertThat(database.sql("select count(*) from link").query(Integer.class).single()).isZero();
    }

    @Test
    void askingGivesNothingAwayAndEndsSoon() throws Exception {
        register("Ohne");
        assertThat(MAILS.next()).isNotNull();
        registerWithAddress("Gesperrt", false);
        accounts.setBlocked(id("Gesperrt"), true);
        for (String who : new String[] { "Niemand", "Ohne", "Gesperrt", "niemand@example.org" }) {
            post("/api/account/forgotten", "{'who':'" + who + "'}").andExpect(status().isNoContent());
        }
        assertThat(MAILS.isSilent()).isTrue();

        registerWithAddress("Anna", false);
        for (int i = 0; i < 5; i++) {
            post("/api/account/forgotten", "{'who':'Anna'}").andExpect(status().isNoContent());
        }
        for (int i = 0; i < 3; i++) {
            assertThat(MAILS.next()).isNotNull();
        }
        assertThat(MAILS.isSilent()).isTrue();
    }

    @Test
    void newsGoToWhoeverWantsThemAndCanBeEnded() throws Exception {
        Cookie chef = admin();
        registerWithAddress("Anna", true);
        registerWithAddress("Ben", false);
        get("/api/admin/mail", chef).andExpect(jsonPath("$.ready").value(true))
            .andExpect(jsonPath("$.news").value(1)).andExpect(jsonPath("$.all").value(2));
        send(HttpMethod.POST, "/api/admin/letters", chef,
            "{'subject':'Frühlingsfest','text':'Hallo {name}, <b>komm</b>!','audience':'news'}")
            .andExpect(status().isNoContent());
        MimeMessage mail = MAILS.next();
        assertThat(mail.getSubject()).isEqualTo("Frühlingsfest");
        assertThat(mail.getAllRecipients()).hasSize(1);
        assertThat(text(mail, "text/plain")).contains("Hallo Anna, <b>komm</b>!");
        assertThat(text(mail, "text/html")).contains("&lt;b&gt;komm");
        String key = token(mail, "neuigkeiten");
        assertThat(MAILS.isSilent()).isTrue();

        post("/api/account/news/end", "{'token':'" + key + "'}").andExpect(status().isNoContent());
        post("/api/account/news/end", "{'token':'falsch'}").andExpect(status().isGone());
        send(HttpMethod.POST, "/api/admin/letters", chef, "{'subject':'Mehr','text':'Text','audience':'news'}")
            .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("nobody"));
        get("/api/admin/letters", chef).andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].sent").value(1)).andExpect(jsonPath("$[0].author").value("Chef"));
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].action").value("letter"))
            .andExpect(jsonPath("$[0].detail").value("Frühlingsfest"));
    }

    @Test
    void aRefusedLetterIsTriedAgain() throws Exception {
        Cookie chef = admin();
        registerWithAddress("Anna", false);
        MAILS.refuses = true;
        send(HttpMethod.POST, "/api/admin/letters", chef,
            "{'subject':'Hallo','text':'Text','audience':'one','account':" + id("Anna") + "}")
            .andExpect(status().isNoContent());
        for (int i = 0; i < 50 && attempts() == 0; i++) {
            Thread.sleep(100);
        }
        assertThat(attempts()).isEqualTo(1);
        long letter = database.sql("select id from letter").query(Long.class).single();
        get("/api/admin/letters/" + letter + "/troubles", chef).andExpect(jsonPath("$[0].name").value("Anna"))
            .andExpect(jsonPath("$[0].state").value("open"))
            .andExpect(jsonPath("$[0].error").value(org.hamcrest.Matchers.containsString("no such box")));

        database.sql("update delivery set state = 'failed'").update();
        MAILS.refuses = false;
        send(HttpMethod.POST, "/api/admin/letters/" + letter + "/retry", chef, "").andExpect(status().isNoContent());
        assertThat(MAILS.next().getSubject()).isEqualTo("Hallo");
    }

    @Test
    void mailsShowTheLogoInTheSeasonOfTheVillage() throws Exception {
        Cookie chef = admin();
        try {
            for (String season : new String[] { "fruehling", "sommer", "herbst", "winter" }) {
                time.set(season, null, 24 * 60, null);
                send(HttpMethod.POST, "/api/admin/mail/test", chef, "{'address':'chef@example.org'}")
                    .andExpect(jsonPath("$.error").isEmpty());
                MimeMessage mail = MAILS.next();
                assertThat(text(mail, "text/html")).contains("src=\"cid:dorf\"", "alt=\"Unna Mühlhausen\"",
                    "href=\"https://spiel.example/\"");
                assertThat(picture(mail)).isEqualTo(getClass().getResourceAsStream("/mail/" + season + ".jpg").readAllBytes());
            }
            // The clocks of the village count, not the date of the server: 31 May 2026, 23:30.
            time.set(null, 1_780_270_200_000L, 24 * 60, null);
            assertThat(time.season()).isEqualTo("fruehling");
        } finally {
            time.set(null, null, 24 * 60, null);
        }
    }

    private int attempts() {
        return database.sql("select attempts from delivery").query(Integer.class).single();
    }

    @Test
    void adminsTryTheMailServerAndSendLinks() throws Exception {
        Cookie chef = admin();
        registerWithAddress("Anna", false);
        register("Ohne");
        assertThat(MAILS.next()).isNotNull();
        send(HttpMethod.POST, "/api/admin/mail/test", chef, "{'address':'chef@example.org'}")
            .andExpect(jsonPath("$.error").isEmpty());
        assertThat(MAILS.next().getSubject()).contains("Testmail");
        MAILS.refuses = true;
        send(HttpMethod.POST, "/api/admin/mail/test", chef, "{'address':'chef@example.org'}")
            .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("no such box")));
        MAILS.refuses = false;
        send(HttpMethod.POST, "/api/users/" + id("Anna") + "/password-link", chef, "").andExpect(status().isNoContent());
        token(MAILS.next(), "passwort");
        send(HttpMethod.POST, "/api/users/" + id("Ohne") + "/password-link", chef, "").andExpect(status().isConflict())
            .andExpect(jsonPath("$.error").value("no-address"));
    }

    /** What an admin sends for the mail server of the tests, with other values for some of it. */
    private static String settings(int port, String host, String user, String password, String from) {
        return """
            {'publicUrl':'https://neu.example/','host':'%s','port':%d,'tls':false,'user':'%s','password':'%s','from':'%s'}
            """.formatted(host, port, user, password, from);
    }

    @Test
    void adminsSetTheMailServer() throws Exception {
        Cookie chef = admin();
        MailServer other = new MailServer();
        send(HttpMethod.PUT, "/api/admin/mail", chef,
            settings(other.port(), "127.0.0.1", "", "", "Das Dorf <dorf@neu.example>")).andExpect(status().isOk())
            .andExpect(jsonPath("$.ready").value(true)).andExpect(jsonPath("$.stored").value(true))
            .andExpect(jsonPath("$.host").value("127.0.0.1:" + other.port()));
        send(HttpMethod.POST, "/api/admin/mail/test", chef, "{'address':'chef@example.org'}")
            .andExpect(jsonPath("$.error").isEmpty());
        assertThat(other.next().getFrom()[0]).hasToString("Das Dorf <dorf@neu.example>");
        assertThat(MAILS.isSilent()).isTrue();
        assertThat(mailer.link("adresse", "x")).startsWith("https://neu.example/konto/");
        // The settings are there again after a restart.
        assertThat(new Mailer(new Mailer.Settings("", "", 587, true, "", "", ""), database, time).host())
            .isEqualTo("127.0.0.1:" + other.port());

        send(HttpMethod.DELETE, "/api/admin/mail", chef, "").andExpect(jsonPath("$.stored").value(false))
            .andExpect(jsonPath("$.host").value("127.0.0.1:" + MAILS.port()));
        send(HttpMethod.POST, "/api/admin/mail/test", chef, "{'address':'chef@example.org'}")
            .andExpect(jsonPath("$.error").isEmpty());
        assertThat(MAILS.next()).isNotNull();
        get("/api/admin/log", chef).andExpect(jsonPath("$[1].action").value("mail-server"))
            .andExpect(jsonPath("$[1].detail").isEmpty())
            .andExpect(jsonPath("$[3].detail").value("127.0.0.1:" + other.port()));
    }

    @Test
    void thePasswordOfTheMailboxStaysOnTheServer() throws Exception {
        Cookie chef = admin();
        String path = "/api/admin/mail";
        send(HttpMethod.PUT, path, chef, settings(587, "smtp.example.org", "a@example.org", "", ""))
            .andExpect(status().isBadRequest()).andExpect(jsonPath(GONE).value("mail-password-again"));
        String answer = send(HttpMethod.PUT, path, chef,
            settings(587, "smtp.example.org", "a@example.org", "streng geheim", "")).andExpect(status().isOk())
            .andExpect(jsonPath("$.settings.hasPassword").value(true)).andReturn().getResponse().getContentAsString();
        assertThat(answer).doesNotContain("streng");

        send(HttpMethod.PUT, path, chef, settings(465, "SMTP.example.org", "a@example.org", "", "b@example.org"))
            .andExpect(status().isOk());
        assertThat(mailer.settings().password()).isEqualTo("streng geheim");
        for (String moved : new String[] { settings(587, "smtp.dieb.example", "a@example.org", "", ""),
            settings(587, "smtp.example.org", "c@example.org", "", "") }) {
            send(HttpMethod.PUT, path, chef, moved).andExpect(status().isBadRequest())
                .andExpect(jsonPath(GONE).value("mail-password-again"));
        }
        assertThat(mailer.host()).isEqualTo("SMTP.example.org:465");
        String secure = settings(587, "smtp.example.org", "a@example.org", "neu", "").replace("false", "true");
        send(HttpMethod.PUT, path, chef, secure).andExpect(status().isOk());
        send(HttpMethod.PUT, path, chef, secure.replace("'neu'", "''").replace("true", "false"))
            .andExpect(status().isBadRequest());
        // Without a user there is no password to keep.
        send(HttpMethod.PUT, path, chef, settings(25, "localhost", "", "", "b@example.org"))
            .andExpect(jsonPath("$.settings.hasPassword").value(false));
        assertThat(database.sql("select password from mail_setting").query(String.class).single()).isEmpty();
    }

    @Test
    void unusableMailSettingsAreRefused() throws Exception {
        Cookie chef = admin();
        String good = settings(587, "smtp.example.org", "", "", "a@example.org");
        String[][] bad = { { good.replace("https:", "ftp:"), "mail-url" }, { good.replace("smtp.example.org", ""), "mail-host" },
            { good.replace("smtp.example.org", "a b"), "mail-host" }, { good.replace("587", "0"), "mail-port" },
            { good.replace("587", "70000"), "mail-port" }, { good.replace("a@example.org", ""), "mail-from" },
            { good.replace("a@example.org", "a@example.org\\nBcc: b@example.org"), "mail-from" } };
        for (String[] each : bad) {
            send(HttpMethod.PUT, "/api/admin/mail", chef, each[0]).andExpect(status().isBadRequest())
                .andExpect(jsonPath(GONE).value(each[1]));
        }
        assertThat(mailer.isStored()).isFalse();
    }

    @Test
    void onlyAdminsSetTheMailServer() throws Exception {
        Cookie anna = register("Anna");
        assertThat(MAILS.next()).isNotNull();
        accounts.setRole(id("Anna"), Role.MODERATOR);
        String body = settings(587, "smtp.example.org", "", "", "a@example.org");
        send(HttpMethod.PUT, "/api/admin/mail", anna, body).andExpect(status().isForbidden());
        send(HttpMethod.DELETE, "/api/admin/mail", anna, "").andExpect(status().isForbidden());
        send(HttpMethod.PUT, "/api/admin/mail", NOBODY, body).andExpect(status().isUnauthorized());
        assertThat(mailer.isStored()).isFalse();
    }
}
