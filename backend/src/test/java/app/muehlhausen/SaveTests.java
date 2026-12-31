package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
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

    private ResultActions save(Cookie session, long known, String game) throws Exception {
        return server.perform(put("/api/save").cookie(session).header(SaveController.VERSION, known).content(game));
    }

    private int games() {
        return database.sql("select count(*) from account_game").query(Integer.class).single();
    }

    @Test
    void eachAccountHasOneGameOfItsOwn() throws Exception {
        server.perform(get("/api/save").cookie(anna)).andExpect(status().isNotFound());
        save(anna, 0, "{\"x\":1}").andExpect(status().isNoContent());
        save(anna, 1, "{\"x\":2}").andExpect(status().isNoContent());
        save(ben, 0, "{\"x\":3}").andExpect(status().isNoContent());
        server.perform(get("/api/save").cookie(anna))
            .andExpect(status().isOk()).andExpect(content().json("{\"x\":2}"));

        accounts.delete(account.id());
        assertThat(games()).isEqualTo(1);
    }

    @Test
    void nobodyReplacesAGameTheyHaveNotSeen() throws Exception {
        server.perform(get("/api/save").cookie(anna)).andExpect(header().string(SaveController.VERSION, "0"));
        save(anna, 0, "{\"x\":1}").andExpect(header().string(SaveController.VERSION, "1"));
        // The phone goes on with the game of the computer.
        save(anna, 1, "{\"x\":2}").andExpect(header().string(SaveController.VERSION, "2"));
        // The computer still has the first game, a new browser none, and the last comes from nowhere.
        for (long known : new long[] { 1, 0, 7, -1 }) {
            save(anna, known, "{\"x\":3}").andExpect(status().isConflict())
                .andExpect(header().string(SaveController.VERSION, "2"))
                .andExpect(content().json("{\"x\":2}"));
        }
        server.perform(put("/api/save").cookie(anna).content("{\"x\":3}")).andExpect(status().is(428));
        server.perform(get("/api/save").cookie(anna)).andExpect(content().json("{\"x\":2}"))
            .andExpect(header().string(SaveController.VERSION, "2"));
        save(anna, 2, "{\"x\":3}").andExpect(status().isNoContent());
    }

    @Test
    void aPageOfAnotherAccountNeitherReadsNorSaves() throws Exception {
        save(ben, 0, "{\"x\":1}").andExpect(status().isNoContent());
        // Anna's page is still open, but Ben has signed in in another tab.
        server.perform(get("/api/save").cookie(ben).header(SaveController.ACCOUNT, account.id()))
            .andExpect(status().isForbidden());
        server.perform(put("/api/save").cookie(ben).header(SaveController.VERSION, 1)
            .header(SaveController.ACCOUNT, account.id()).content("{\"x\":2}")).andExpect(status().isForbidden());
        server.perform(get("/api/save").cookie(ben)).andExpect(content().json("{\"x\":1}"));
        server.perform(put("/api/save").cookie(anna).header(SaveController.VERSION, 0)
            .header(SaveController.ACCOUNT, account.id()).content("{}")).andExpect(status().isNoContent());
    }

    @Test
    void ofTwoDevicesSavingAtOnceOnlyOneGetsThrough() throws Exception {
        for (int known = 0; known < 20; known++) {
            long version = known;
            Callable<Integer> attempt = () -> save(anna, version, "{\"x\":1}").andReturn().getResponse().getStatus();
            try (ExecutorService devices = Executors.newFixedThreadPool(2)) {
                List<Integer> answers = new ArrayList<>();
                for (Future<Integer> answer : devices.invokeAll(List.of(attempt, attempt))) {
                    answers.add(answer.get());
                }
                assertThat(answers).containsExactlyInAnyOrder(204, 409);
            }
        }
    }

    @Test
    void nobodyGetsInWithoutASession() throws Exception {
        for (Cookie none : new Cookie[] { new Cookie("other", "x"), new Cookie(AccountController.COOKIE, "wrong") }) {
            save(none, 0, "{}").andExpect(status().isUnauthorized());
            server.perform(get("/api/save").cookie(none)).andExpect(status().isUnauthorized());
            server.perform(get("/api/save").cookie(none).header("Save-Code", CODE))
                .andExpect(status().isUnauthorized());
        }
        assertThat(games()).isZero();
    }

    @Test
    void whatIsNoSavedGameIsRefused() throws Exception {
        save(anna, 0, "[]").andExpect(status().isBadRequest());
        save(anna, 0, "").andExpect(status().isBadRequest());
        save(anna, 0, "{\"x\":").andExpect(status().isBadRequest());
        save(anna, 0, "{\"x\":\"" + "a".repeat(16 * 1024) + "\"}").andExpect(status().is(413));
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
