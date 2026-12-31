package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class SaveTests {

    private static final String CODE = "ABCDEFGH23456789";

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    MockMvc server;

    private Accounts.Account account;
    private Cookie anna, ben;

    @BeforeEach
    void start() {
        database.sql("delete from saved_game").update();
        database.sql("delete from account").update();
        account = accounts.register("Anna", "password");
        anna = new Cookie(AccountController.COOKIE, accounts.open(account));
        ben = new Cookie(AccountController.COOKIE, accounts.open(accounts.register("Ben", "password")));
    }

    private ResultActions save(Cookie session, String game) throws Exception {
        return server.perform(put("/api/save").cookie(session).content(game));
    }

    private int games() {
        return database.sql("select count(*) from account_game").query(Integer.class).single();
    }

    @Test
    void eachAccountHasOneGameOfItsOwn() throws Exception {
        server.perform(get("/api/save").cookie(anna)).andExpect(status().isNotFound());
        save(anna, "{\"x\":1}").andExpect(status().isNoContent());
        save(anna, "{\"x\":2}").andExpect(status().isNoContent());
        save(ben, "{\"x\":3}").andExpect(status().isNoContent());
        server.perform(get("/api/save").cookie(anna))
            .andExpect(status().isOk()).andExpect(content().json("{\"x\":2}"));

        accounts.delete(account.id());
        assertThat(games()).isEqualTo(1);
    }

    @Test
    void nobodyGetsInWithoutASession() throws Exception {
        for (Cookie none : new Cookie[] { new Cookie("other", "x"), new Cookie(AccountController.COOKIE, "wrong") }) {
            save(none, "{}").andExpect(status().isUnauthorized());
            server.perform(get("/api/save").cookie(none)).andExpect(status().isUnauthorized());
            server.perform(get("/api/save").cookie(none).header("Save-Code", CODE))
                .andExpect(status().isUnauthorized());
        }
        assertThat(games()).isZero();
    }

    @Test
    void whatIsNoSavedGameIsRefused() throws Exception {
        save(anna, "[]").andExpect(status().isBadRequest());
        save(anna, "").andExpect(status().isBadRequest());
        save(anna, "{\"x\":").andExpect(status().isBadRequest());
        save(anna, "{\"x\":\"" + "a".repeat(16 * 1024) + "\"}").andExpect(status().is(413));
        assertThat(games()).isZero();
    }

    @Test
    void aGameFromBeforeAccountsCanBeReadWithItsCode() throws Exception {
        database.sql("insert into saved_game (code_hash, game) values (?, cast(? as json))")
            .param(Secrets.hash(CODE)).param("{\"x\":7}").update();
        server.perform(get("/api/save").cookie(anna).header("Save-Code", CODE))
            .andExpect(status().isOk()).andExpect(content().json("{\"x\":7}"));
        server.perform(get("/api/save").cookie(anna).header("Save-Code", "ZZZZZZZZZZZZZZZZ"))
            .andExpect(status().isNotFound());
        server.perform(get("/api/save").cookie(anna).header("Save-Code", "../../etc"))
            .andExpect(status().isBadRequest());
    }
}
