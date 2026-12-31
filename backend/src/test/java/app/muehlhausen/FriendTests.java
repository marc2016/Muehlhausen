package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class FriendTests {

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    Avatars avatars;

    @Autowired
    Friends friends;

    @MockitoSpyBean
    Village village;

    @Autowired
    MockMvc server;

    private Accounts.Account anna;
    private Accounts.Account ben;
    private Cookie session;

    @BeforeEach
    void register() {
        database.sql("delete from account").update();
        anna = accounts.register("Anna", "password");
        ben = accounts.register("Ben", "password");
        session = new Cookie(AccountController.COOKIE, accounts.open(anna));
        when(village.present()).thenReturn(Set.of(anna.id(), ben.id()));
    }

    private ResultActions send(HttpMethod method, String path) throws Exception {
        return server.perform(request(method, "/api/friends" + path).cookie(session));
    }

    @Test
    void aFriendStaysOnTheListUntilTakenOff() throws Exception {
        avatars.set(ben.id(), Map.of("skin", 4));
        send(HttpMethod.PUT, "/" + ben.id()).andExpect(status().isNoContent());
        send(HttpMethod.PUT, "/" + ben.id()).andExpect(status().isNoContent());
        accounts.rename(ben.id(), "Benno");
        send(HttpMethod.GET, "").andExpect(content().json(
            "[{\"account\":%d,\"name\":\"Benno\",\"avatar\":{\"skin\":4}}]".formatted(ben.id())));
        // Ben has not added Anna.
        assertThat(friends.of(ben.id())).isEmpty();
        send(HttpMethod.DELETE, "/" + ben.id()).andExpect(status().isNoContent());
        send(HttpMethod.GET, "").andExpect(content().json("[]"));
    }

    @Test
    void onlyOthersInTheVillageCanBeAdded() throws Exception {
        send(HttpMethod.PUT, "/" + anna.id()).andExpect(status().isConflict())
            .andExpect(jsonPath("$.error").value("self"));
        when(village.present()).thenReturn(Set.of(anna.id()));
        send(HttpMethod.PUT, "/" + ben.id()).andExpect(status().isNotFound())
            .andExpect(jsonPath("$.error").value("not-here"));
        assertThat(friends.of(anna.id())).isEmpty();
    }

    @Test
    void onlyWhoIsSignedInHasFriends() throws Exception {
        session = new Cookie(AccountController.COOKIE, "nobody");
        send(HttpMethod.GET, "").andExpect(status().isUnauthorized());
        send(HttpMethod.PUT, "/" + ben.id()).andExpect(status().isUnauthorized());
        send(HttpMethod.DELETE, "/" + ben.id()).andExpect(status().isUnauthorized());
    }

    @Test
    void aDeletedAccountIsOnNoList() {
        friends.add(anna.id(), ben.id());
        accounts.delete(ben.id());
        assertThat(friends.of(anna.id())).isEmpty();
    }

    @Test
    void theListHasAnEnd() {
        // Straight into the database, because the server lets nobody register so many at once.
        database.sql("""
            insert into account (name, name_key, password_hash)
            select 'Freund ' || n, 'freund ' || n, 'x' from generate_series(1, ?) n
            """).param(Friends.MOST).update();
        database.sql("select id from account where name like 'Freund %'").query(Long.class).list()
            .forEach(id -> friends.add(anna.id(), id));
        assertThatThrownBy(() -> friends.add(anna.id(), ben.id())).isInstanceOf(Refusal.class);
        assertThat(friends.of(anna.id())).hasSize(Friends.MOST);
        // Whoever is on the list already is no new friend.
        friends.add(anna.id(), friends.of(anna.id()).getFirst().account());
    }
}
