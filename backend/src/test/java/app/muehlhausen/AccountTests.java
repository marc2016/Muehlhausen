package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.muehlhausen.Accounts.Role;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = { "muehlhausen.admin-code=correct-horse-battery", "muehlhausen.max-accounts=4" })
@AutoConfigureMockMvc
// The server counts failed attempts, which must not reach the next test.
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class AccountTests {

    private static final String PASSWORD = "geheim und lang";
    private static final Cookie NOBODY = new Cookie("other", "x");

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    MockMvc server;

    @BeforeEach
    void empty() {
        database.sql("delete from account").update();
        accounts.setRegistrationOpen(true);
    }

    private ResultActions send(HttpMethod method, String path, Cookie session, String body) throws Exception {
        return server.perform(request(method, path).cookie(session)
            .contentType(MediaType.APPLICATION_JSON).content(body.replace('\'', '"')));
    }

    private static String person(String name, String password) {
        return "{'name':'%s','password':'%s','address':'%s@example.org'}".formatted(name, password,
            Integer.toHexString(name.hashCode()));
    }

    private static Cookie session(ResultActions answer) {
        return answer.andReturn().getResponse().getCookie(AccountController.COOKIE);
    }

    private static Cookie browser(ResultActions answer) {
        return answer.andReturn().getResponse().getCookie(AccountController.BROWSER);
    }

    private Cookie register(String name) throws Exception {
        return session(send(HttpMethod.POST, "/api/account", NOBODY, person(name, PASSWORD)).andExpect(status().isOk()));
    }

    private ResultActions signIn(String name, String password) throws Exception {
        return send(HttpMethod.POST, "/api/session", NOBODY, person(name, password));
    }

    private ResultActions state(Cookie session) throws Exception {
        return server.perform(get("/api/account").cookie(session)).andExpect(status().isOk());
    }

    private long id(String name) {
        return database.sql("select id from account where name = ?").param(name).query(Long.class).single();
    }

    private Cookie registerAs(String name, Role role) throws Exception {
        Cookie session = register(name);
        accounts.setRole(id(name), role);
        return session;
    }

    @Test
    void registerSignOutAndSignInAgain() throws Exception {
        state(NOBODY).andExpect(jsonPath("$.account").isEmpty()).andExpect(jsonPath("$.registration").value(true));
        Cookie first = register("Jörg M.");
        assertThat(first.isHttpOnly()).isTrue();
        assertThat(first.getAttribute("SameSite")).isEqualTo("Strict");
        state(first).andExpect(jsonPath("$.account.name").value("Jörg M."))
            .andExpect(jsonPath("$.account.role").value("player"));

        server.perform(delete("/api/session").cookie(first)).andExpect(status().isNoContent());
        state(first).andExpect(jsonPath("$.account").isEmpty());

        signIn("jörg m.", "falsches Passwort").andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error").value("wrong"));
        signIn("Niemand", PASSWORD).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error").value("wrong"));
        state(session(signIn(" JÖRG M. ", PASSWORD).andExpect(status().isOk())))
            .andExpect(jsonPath("$.account.name").value("Jörg M."));
    }

    @Test
    void theDatabaseHoldsNeitherPasswordsNorSessions() throws Exception {
        Cookie session = register("Anna");
        String all = database.sql("select password_hash || (select string_agg(token_hash, ' ') from session) from account")
            .query(String.class).single();
        assertThat(all).doesNotContain(PASSWORD).doesNotContain(session.getValue());
    }

    @Test
    void theCookieIsForTlsOnlyWhereThereIsTls() throws Exception {
        Cookie session = register("Anna");
        state(session).andExpect(header().string("Set-Cookie", not(containsString("Secure"))));
        server.perform(get("/api/account").cookie(session).header("X-Forwarded-Proto", "https"))
            .andExpect(header().string("Set-Cookie", containsString("Secure")));
    }

    @ParameterizedTest
    @CsvSource({ "An,geheim und lang,name", "' ',geheim und lang,name", "Anna<b>,geheim und lang,name",
        "Ein viel zu langer Name,geheim und lang,name", "Anna  B,geheim und lang,name", "Анна,geheim und lang,name",
        "Anna,kurz,password",
        "Anna,ääääääääääääääääääääääääääääääääääääääääääääääääää,password" })
    void unusableNamesAndPasswordsAreRefused(String name, String password, String reason) throws Exception {
        send(HttpMethod.POST, "/api/account", NOBODY, person(name, password))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value(reason));
        send(HttpMethod.POST, "/api/account", NOBODY, "{}").andExpect(status().isBadRequest());
    }

    @Test
    void namesAreUniqueAndPlacesLimited() throws Exception {
        register("Anna");
        send(HttpMethod.POST, "/api/account", NOBODY, person("ANNA", PASSWORD))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("taken"));
        register("Ben");
        register("Cem");
        register("Dora");
        send(HttpMethod.POST, "/api/account", NOBODY, person("Emil", PASSWORD))
            .andExpect(status().is(507)).andExpect(jsonPath("$.error").value("full"));
    }

    @Test
    void otherSitesCannotSendForms() throws Exception {
        server.perform(request(HttpMethod.POST, "/api/session").contentType(MediaType.TEXT_PLAIN)
            .content(person("Anna", PASSWORD))).andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void guessingPasswordsAndCodesEndsSoon() throws Exception {
        Cookie anna = register("Anna");
        register("Ben");
        for (int i = 0; i < 10; i++) {
            signIn("Anna", "falsches Passwort").andExpect(status().isUnauthorized());
            send(HttpMethod.POST, "/api/account/admin", anna, "{'code':'wrong'}").andExpect(status().isForbidden());
        }
        signIn("Anna", PASSWORD).andExpect(status().isTooManyRequests());
        send(HttpMethod.POST, "/api/account/admin", anna, "{'code':'correct-horse-battery'}")
            .andExpect(status().isTooManyRequests());
        signIn("Ben", PASSWORD).andExpect(status().isOk());
        accounts.becomeAdmin(accounts.signIn("Ben", PASSWORD, ""), "correct-horse-battery");
    }

    @Test
    void strangersDoNotShutAPlayerOut() throws Exception {
        ResultActions registered = send(HttpMethod.POST, "/api/account", NOBODY, person("Anna", PASSWORD));
        Cookie session = session(registered), browser = browser(registered);
        assertThat(browser.isHttpOnly()).isTrue();
        // Browsers from before get theirs with the next visit.
        assertThat(browser(state(session)).getValue()).isEqualTo(browser.getValue());
        Cookie other = browser(send(HttpMethod.POST, "/api/account", NOBODY, person("Ben", PASSWORD)));

        for (int i = 0; i < 10; i++) {
            signIn("Anna", "falsches Passwort").andExpect(status().isUnauthorized());
        }
        signIn("Anna", PASSWORD).andExpect(status().isTooManyRequests());
        for (Cookie worthless : new Cookie[] { other, new Cookie(AccountController.BROWSER, "x") }) {
            send(HttpMethod.POST, "/api/session", worthless, person("Anna", PASSWORD))
                .andExpect(status().isTooManyRequests());
        }
        send(HttpMethod.POST, "/api/session", browser, person("Anna", PASSWORD)).andExpect(status().isOk());
        signIn("Anna", PASSWORD).andExpect(status().isTooManyRequests());

        String change = "{'password':'" + PASSWORD + "','newPassword':'neu und lang'}";
        send(HttpMethod.PUT, "/api/account/password", session, change).andExpect(status().isOk());
        signIn("Anna", "neu und lang").andExpect(status().isOk());
    }

    @Test
    void aKnownBrowserMayNotGuessForEverEither() throws Exception {
        Cookie browser = browser(send(HttpMethod.POST, "/api/account", NOBODY, person("Anna", PASSWORD)));
        for (int i = 0; i < 10; i++) {
            send(HttpMethod.POST, "/api/session", browser, person("Anna", "falsch")).andExpect(status().isUnauthorized());
        }
        send(HttpMethod.POST, "/api/session", browser, person("Anna", PASSWORD)).andExpect(status().isTooManyRequests());
        signIn("Anna", PASSWORD).andExpect(status().isOk());
    }

    @Test
    void anOldSessionEnds() throws Exception {
        Cookie session = register("Anna");
        database.sql("update session set expires_at = now() - interval '1 second'").update();
        state(session).andExpect(jsonPath("$.account").isEmpty());
        accounts.forgetOldSessions();
        assertThat(database.sql("select count(*) from session").query(Integer.class).single()).isZero();
    }

    @Test
    void aNewPasswordEndsOtherSessions() throws Exception {
        Cookie here = register("Anna"), elsewhere = session(signIn("Anna", PASSWORD));
        send(HttpMethod.PUT, "/api/account/password", here, "{'password':'falsch','newPassword':'neu und lang'}")
            .andExpect(status().isUnauthorized());
        Cookie now = session(send(HttpMethod.PUT, "/api/account/password", here,
            "{'password':'" + PASSWORD + "','newPassword':'neu und lang'}").andExpect(status().isOk()));
        state(elsewhere).andExpect(jsonPath("$.account").isEmpty());
        state(now).andExpect(jsonPath("$.account.name").value("Anna"));
        signIn("Anna", PASSWORD).andExpect(status().isUnauthorized());
        signIn("Anna", "neu und lang").andExpect(status().isOk());
    }

    @Test
    void playersDeleteTheirAccountWithTheirPassword() throws Exception {
        Cookie anna = register("Anna");
        send(HttpMethod.POST, "/api/account/delete", anna, "{'password':'falsch'}").andExpect(status().isUnauthorized());
        send(HttpMethod.POST, "/api/account/delete", anna, "{'password':'" + PASSWORD + "'}")
            .andExpect(status().isNoContent());
        assertThat(database.sql("select count(*) from account").query(Integer.class).single()).isZero();
        register("Anna");
    }

    @Test
    void theCodeMakesAnAdminWhoSetsTheRules() throws Exception {
        Cookie anna = register("Anna"), ben = register("Ben");
        server.perform(get("/api/users").cookie(anna)).andExpect(status().isForbidden());
        send(HttpMethod.POST, "/api/account/admin", anna, "{'code':'correct-horse-battery'}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("admin"));

        server.perform(get("/api/users").cookie(anna)).andExpect(jsonPath("$.total").value(2))
            .andExpect(jsonPath("$.users[1].name").value("Ben")).andExpect(jsonPath("$.users[1].password").doesNotExist());
        server.perform(get("/api/users?search=BE").cookie(anna)).andExpect(jsonPath("$.total").value(1));

        String user = "/api/users/" + id("Ben");
        send(HttpMethod.PUT, user + "/role", anna, "{'role':'king'}").andExpect(status().isBadRequest());
        send(HttpMethod.PUT, user + "/role", anna, "{'role':'moderator'}").andExpect(status().isNoContent());
        state(ben).andExpect(jsonPath("$.account.role").value("moderator"));

        String password = send(HttpMethod.PUT, user + "/password", anna, "").andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString().replaceAll(".*:\"|\"}", "");
        state(ben).andExpect(jsonPath("$.account").isEmpty());
        signIn("Ben", password).andExpect(status().isOk());

        send(HttpMethod.PUT, "/api/registration", anna, "{'open':false}").andExpect(status().isNoContent());
        send(HttpMethod.POST, "/api/account", NOBODY, person("Cem", PASSWORD))
            .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("closed"));

        server.perform(delete(user).cookie(anna)).andExpect(status().isNoContent());
        server.perform(delete(user).cookie(anna)).andExpect(status().isNotFound());
        server.perform(delete("/api/users/" + id("Anna")).cookie(anna)).andExpect(status().isConflict());
    }

    @Test
    void moderatorsBlockPlayersAndNothingElse() throws Exception {
        Cookie mod = registerAs("Mod", Role.MODERATOR), player = register("Player");
        registerAs("Admin", Role.ADMIN);
        String user = "/api/users/" + id("Player");
        send(HttpMethod.PUT, user + "/blocked", player, "{'blocked':true}").andExpect(status().isForbidden());
        send(HttpMethod.PUT, "/api/users/" + id("Admin") + "/blocked", mod, "{'blocked':true}")
            .andExpect(status().isForbidden());
        send(HttpMethod.PUT, user + "/role", mod, "{'role':'admin'}").andExpect(status().isForbidden());
        send(HttpMethod.PUT, user + "/password", mod, "").andExpect(status().isForbidden());
        send(HttpMethod.PUT, "/api/registration", mod, "{'open':false}").andExpect(status().isForbidden());
        server.perform(delete(user).cookie(mod)).andExpect(status().isForbidden());

        send(HttpMethod.PUT, user + "/blocked", mod, "{'blocked':true}").andExpect(status().isNoContent());
        state(player).andExpect(jsonPath("$.account").isEmpty());
        signIn("Player", PASSWORD).andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("blocked"));
        send(HttpMethod.PUT, user + "/blocked", mod, "{'blocked':false}").andExpect(status().isNoContent());
        signIn("Player", PASSWORD).andExpect(status().isOk());
    }

    @Test
    void anAvatarBelongsToItsAccount() throws Exception {
        Cookie anna = register("Anna");
        Cookie ben = register("Ben");
        send(HttpMethod.GET, "/api/account/avatar", anna, "").andExpect(status().isNoContent());
        send(HttpMethod.PUT, "/api/account/avatar", anna, "{'skin':1,'hatColour':3}").andExpect(status().isNoContent());
        send(HttpMethod.PUT, "/api/account/avatar", anna, "{'skin':2,'hatColour':3}").andExpect(status().isNoContent());
        send(HttpMethod.GET, "/api/account/avatar", anna, "").andExpect(status().isOk())
            .andExpect(jsonPath("$.skin").value(2)).andExpect(jsonPath("$.hatColour").value(3));
        send(HttpMethod.GET, "/api/account/avatar", ben, "").andExpect(status().isNoContent());
        send(HttpMethod.GET, "/api/account/avatar", NOBODY, "").andExpect(status().isUnauthorized());
        send(HttpMethod.PUT, "/api/account/avatar", NOBODY, "{'skin':1}").andExpect(status().isUnauthorized());

        accounts.delete(id("Anna"));
        assertThat(database.sql("select count(*) from avatar").query(Long.class).single()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = { "{}", "[]", "{'skin':-1}", "{'skin':100}", "{'skin':null}", "{'skin':'<b>'}", "{'<b>':1}",
        "{'averyveryverylongname':1}" })
    void unusableAvatarsAreRefused(String avatar) throws Exception {
        Cookie anna = register("Anna");
        send(HttpMethod.PUT, "/api/account/avatar", anna, "{'skin':1}").andExpect(status().isNoContent());
        send(HttpMethod.PUT, "/api/account/avatar", anna, avatar).andExpect(status().isBadRequest());
        send(HttpMethod.GET, "/api/account/avatar", anna, "").andExpect(jsonPath("$.skin").value(1));
    }
}
