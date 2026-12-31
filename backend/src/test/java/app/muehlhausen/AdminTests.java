package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** The admin area on a server that has no mail server. */
@SpringBootTest
@AutoConfigureMockMvc
class AdminTests {

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    AdminLog log;

    @Autowired
    MockMvc server;

    private Cookie chef;
    private Cookie mod;
    private Account anna;

    @BeforeEach
    void people() {
        database.sql("delete from account").update();
        database.sql("delete from admin_log").update();
        accounts.setRegistrationOpen(true);
        chef = as(accounts.register("Chef", "geheim und lang"), Role.ADMIN);
        mod = as(accounts.register("Mod", "geheim und lang"), Role.MODERATOR);
        anna = accounts.register("Anna", "geheim und lang");
        database.sql("update account set mail = 'anna@example.org', mail_confirmed = true where id = ?").param(anna.id()).update();
    }

    private Cookie as(Account account, Role role) {
        accounts.setRole(account.id(), role);
        return new Cookie(AccountController.COOKIE, accounts.open(account));
    }

    private ResultActions send(HttpMethod method, String path, Cookie session, String body) throws Exception {
        return server.perform(request(method, path).cookie(session)
            .contentType(MediaType.APPLICATION_JSON).content(body.replace('\'', '"')));
    }

    private ResultActions get(String path, Cookie session) throws Exception {
        return send(HttpMethod.GET, path, session, "");
    }

    @Test
    void theOverviewCounts() throws Exception {
        accounts.setBlocked(anna.id(), true);
        database.sql("update account set created_at = now() - interval '10 days', seen_at = now() - interval '9 days' where id = ?")
            .param(anna.id()).update();
        get("/api/admin/overview", mod).andExpect(status().isOk())
            .andExpect(jsonPath("$.accounts").value(3)).andExpect(jsonPath("$.blocked").value(1))
            .andExpect(jsonPath("$.newThisWeek").value(2)).andExpect(jsonPath("$.seenThisWeek").value(2))
            .andExpect(jsonPath("$.withAddress").value(1)).andExpect(jsonPath("$.present").value(0))
            .andExpect(jsonPath("$.mail").value(false))
            .andExpect(jsonPath("$.days.length()").value(30)).andExpect(jsonPath("$.days[29].accounts").value(2));
    }

    @Test
    void moderatorsSeeNoAddresses() throws Exception {
        get("/api/users?search=anna", mod).andExpect(jsonPath("$.users[0].name").value("Anna"))
            .andExpect(jsonPath("$.users[0].address").isEmpty());
        get("/api/users?search=example.org", mod).andExpect(jsonPath("$.total").value(0));
        get("/api/users?state=address", mod).andExpect(status().isBadRequest());
        get("/api/users?search=EXAMPLE.org", chef).andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.users[0].address").value("anna@example.org"));
    }

    @Test
    void onlyAdminsGetIntoTheRest() throws Exception {
        Cookie player = new Cookie(AccountController.COOKIE, accounts.open(anna));
        get("/api/admin/overview", player).andExpect(status().isForbidden());
        for (String path : new String[] { "/api/admin/mail", "/api/admin/letters", "/api/admin/letters/1/troubles",
            "/api/admin/log" }) {
            get(path, chef).andExpect(status().isOk());
            get(path, mod).andExpect(status().isForbidden());
            get(path, new Cookie("other", "x")).andExpect(status().isUnauthorized());
        }
        get("/api/time", mod).andExpect(status().isOk());
        get("/api/time", player).andExpect(status().isForbidden());
        String user = "/api/users/" + anna.id();
        send(HttpMethod.PUT, user + "/name", mod, "{'name':'Bea'}").andExpect(status().isForbidden());
        send(HttpMethod.DELETE, user + "/sessions", mod, "").andExpect(status().isForbidden());
        send(HttpMethod.POST, user + "/password-link", mod, "").andExpect(status().isForbidden());
        send(HttpMethod.POST, "/api/admin/letters", mod, "{}").andExpect(status().isForbidden());
        send(HttpMethod.POST, "/api/admin/letters/1/retry", mod, "").andExpect(status().isForbidden());
        send(HttpMethod.POST, "/api/admin/mail/test", mod, "{}").andExpect(status().isForbidden());
    }

    @Test
    void filterAndOrder() throws Exception {
        accounts.setBlocked(anna.id(), true);
        get("/api/users?role=moderator", chef).andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.users[0].devices").value(1));
        get("/api/users?state=blocked", chef).andExpect(jsonPath("$.users[0].name").value("Anna"));
        get("/api/users?state=present", chef).andExpect(jsonPath("$.total").value(0));
        get("/api/users?state=no-address", chef).andExpect(jsonPath("$.total").value(2));
        get("/api/users?order=new", chef).andExpect(jsonPath("$.users[0].name").value("Anna"));
        get("/api/users?order=id;drop", chef).andExpect(status().isBadRequest());
    }

    @Test
    void mute() throws Exception {
        String user = "/api/users/" + anna.id() + "/muted";
        Cookie player = new Cookie(AccountController.COOKIE, accounts.open(anna));
        send(HttpMethod.PUT, user, player, "{'minutes':60}").andExpect(status().isForbidden());
        send(HttpMethod.PUT, user, mod, "{'minutes':60}").andExpect(status().isNoContent());
        get("/api/users?state=muted", mod).andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.users[0].name").value("Anna")).andExpect(jsonPath("$.users[0].mutedUntil").isNotEmpty());
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].action").value("mute"))
            .andExpect(jsonPath("$[0].detail").value("60"));
        for (int wrong : new int[] { -1, 43_201 }) {
            send(HttpMethod.PUT, user, mod, "{'minutes':" + wrong + "}").andExpect(status().isBadRequest());
        }
        send(HttpMethod.PUT, user, mod, "{'minutes':0}").andExpect(status().isNoContent());
        get("/api/users?state=muted", mod).andExpect(jsonPath("$.total").value(0));

        long chefId = accounts.signedIn(chef.getValue()).orElseThrow().id();
        send(HttpMethod.PUT, "/api/users/" + chefId + "/muted", mod, "{'minutes':60}").andExpect(status().isForbidden());
        send(HttpMethod.PUT, "/api/users/" + chefId + "/muted", chef, "{'minutes':60}").andExpect(status().isConflict());
    }

    @Test
    void renameAndSignOut() throws Exception {
        String user = "/api/users/" + anna.id();
        send(HttpMethod.PUT, user + "/name", chef, "{'name':'mod'}").andExpect(status().isConflict());
        send(HttpMethod.PUT, user + "/name", chef, "{'name':'x'}").andExpect(status().isBadRequest());
        send(HttpMethod.PUT, user + "/name", chef, "{'name':'Bea'}").andExpect(status().isNoContent());
        assertThat(accounts.signIn("bea", "geheim und lang", "").id()).isEqualTo(anna.id());
        String token = accounts.open(anna);
        send(HttpMethod.DELETE, user + "/sessions", chef, "").andExpect(status().isNoContent());
        assertThat(accounts.signedIn(token)).isEmpty();
    }

    @Test
    void theLogForgetsDeletedNamesAndOldEntries() throws Exception {
        send(HttpMethod.PUT, "/api/users/" + anna.id() + "/blocked", mod, "{'blocked':true}")
            .andExpect(status().isNoContent());
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].actor").value("Mod"))
            .andExpect(jsonPath("$[0].action").value("block")).andExpect(jsonPath("$[0].target").value("Anna"));
        send(HttpMethod.DELETE, "/api/users/" + anna.id(), chef, "").andExpect(status().isNoContent());
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].action").value("delete"))
            .andExpect(jsonPath("$[1].target").isEmpty());
        database.sql("update admin_log set at = now() - interval '181 days'").update();
        log.forgetOld();
        get("/api/admin/log", chef).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void withoutAMailServerNothingIsPromised() throws Exception {
        get("/api/account", chef).andExpect(jsonPath("$.mail").value(false));
        get("/api/admin/mail", chef).andExpect(jsonPath("$.ready").value(false))
            .andExpect(jsonPath("$.missing.length()").value(3));
        send(HttpMethod.POST, "/api/account/forgotten", chef, "{'who':'Anna'}").andExpect(status().isConflict())
            .andExpect(jsonPath("$.error").value("no-mail"));
        // The address is needed all the same, and waits for a mail server.
        send(HttpMethod.POST, "/api/account", chef, "{'name':'Neu','password':'geheim und lang'}")
            .andExpect(status().isBadRequest());
        send(HttpMethod.POST, "/api/account", chef, "{'name':'Neu','password':'geheim und lang','address':'a@example.org'}")
            .andExpect(status().isOk());
        assertThat(accounts.signIn("a@example.org", "geheim und lang", "").name()).isEqualTo("Neu");
        send(HttpMethod.POST, "/api/admin/letters", chef, "{'subject':'A','text':'B','audience':'all'}")
            .andExpect(status().isConflict());
    }
}
