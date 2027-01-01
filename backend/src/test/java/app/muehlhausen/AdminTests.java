package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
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
    Statistics statistics;

    @Autowired
    MockMvc server;

    private Cookie chef;
    private Cookie mod;
    private Account anna;

    @BeforeEach
    void people() {
        database.sql("delete from account").update();
        database.sql("delete from admin_log").update();
        database.sql("truncate stat_day, stat_hour, stat_length, stat_ride").update();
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
            "/api/admin/log",
            "/api/admin/statistics" }) {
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
    void theLogTellsWhatPlayersDo() throws Exception {
        String anna = "{'name':'Anna','password':'geheim und lang'}";
        send(HttpMethod.POST, "/api/session", mod, anna).andExpect(status().isOk());
        for (int i = 0; i < 12; i++) {
            send(HttpMethod.POST, "/api/session", mod, "{'name':'Anna','password':'falsch falsch'}");
        }
        send(HttpMethod.POST, "/api/account/admin", mod, "{'code':'falsch'}").andExpect(status().isForbidden());
        send(HttpMethod.DELETE, "/api/session", mod, "").andExpect(status().isNoContent());
        get("/api/admin/log?area=account", chef).andExpect(jsonPath("$.length()").value(4))
            .andExpect(jsonPath("$[0].action").value("leave")).andExpect(jsonPath("$[0].actor").value("Mod"))
            .andExpect(jsonPath("$[1].action").value("wrong-code"))
            .andExpect(jsonPath("$[2].action").value("locked")).andExpect(jsonPath("$[2].actor").isEmpty())
            .andExpect(jsonPath("$[2].target").value("Anna"))
            .andExpect(jsonPath("$[3].action").value("sign-in")).andExpect(jsonPath("$[3].actor").value("Anna"));
        get("/api/admin/log?search=ANN", chef).andExpect(jsonPath("$.length()").value(2));
        get("/api/admin/log?area=admin", chef).andExpect(jsonPath("$.length()").value(0));
        get("/api/admin/log?area=other", chef).andExpect(status().isBadRequest());

        // After 30 days it is gone, and earlier together with the account.
        database.sql("update admin_log set at = now() - interval '31 days' where action = 'leave'").update();
        log.forgetOld();
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].action").value("wrong-code"));
        send(HttpMethod.DELETE, "/api/users/" + this.anna.id(), chef, "").andExpect(status().isNoContent());
        get("/api/admin/log", chef).andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].action").value("delete"));
    }

    @Test
    void oneEntryForEachVisit() throws Exception {
        Visits visits = new Visits(null, log, statistics);
        long minute = Duration.ofMinutes(1).toNanos();
        LocalDateTime time = LocalDateTime.now(Visits.ZONE);
        Set<Long> here = Set.of(anna.id());
        visits.look(here, Map.of(), 0, time);
        get("/api/admin/log?area=village", chef).andExpect(jsonPath("$[0].actor").value("Anna"))
            .andExpect(jsonPath("$[0].detail").isEmpty());
        visits.look(here, Map.of(), 3 * minute, time);
        visits.look(Set.of(), Map.of(), 4 * minute, time);
        // Only the connection was lost.
        visits.look(here, Map.of(), 7 * minute, time);
        get("/api/admin/log?area=village", chef).andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].detail").value("7"));
        visits.look(here, Map.of(), 20 * minute, time);
        get("/api/admin/log?area=village", chef).andExpect(jsonPath("$.length()").value(2));
        // An account that is gone by now.
        visits.look(Set.of(-1L), Map.of(), 21 * minute, time);
        get("/api/admin/log?area=village", chef).andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void statisticsAreSumsOfVisits() throws Exception {
        Visits visits = new Visits(null, log, statistics);
        long minute = Duration.ofMinutes(1).toNanos(), id = anna.id();
        LocalDateTime time = LocalDate.now(Visits.ZONE).atTime(15, 0);
        int weekday = time.getDayOfWeek().getValue() - 1;
        visits.look(Set.of(id), Map.of(), 0, time);
        for (int i = 1; i <= 25; i++) {
            visits.look(Set.of(id), i <= 10 ? Map.of(id, "tractor") : i == 11 ? Map.of(id, "nonsense") : Map.of(),
                i * minute, time.plusMinutes(i));
        }
        // Somebody else for a moment, at the same time and in the next hour.
        long other = accounts.register("Ben", "geheim und lang").id();
        visits.look(Set.of(id, other), Map.of(), 26 * minute, time.plusHours(1));

        String path = "/api/admin/statistics?range=";
        get(path + "week", chef).andExpect(status().isOk()).andExpect(jsonPath("$.days.length()").value(7))
            .andExpect(jsonPath("$.since").value(time.toLocalDate().toString()))
            .andExpect(jsonPath("$.players").value(4)).andExpect(jsonPath("$.peak").value(2))
            .andExpect(jsonPath("$.days[6].day").value(time.toLocalDate().toString()))
            .andExpect(jsonPath("$.days[6].players").value(2)).andExpect(jsonPath("$.days[6].seconds").value(26 * 60))
            .andExpect(jsonPath("$.days[6].accounts").value(4)).andExpect(jsonPath("$.days[5].accounts").value(0))
            .andExpect(jsonPath("$.week[" + weekday + "][15]").value(25 * 60))
            .andExpect(jsonPath("$.week[" + weekday + "][16]").value(60))
            .andExpect(jsonPath("$.lengths[0]").value(1)).andExpect(jsonPath("$.lengths[1]").value(0))
            .andExpect(jsonPath("$.lengths[2]").value(1))
            .andExpect(jsonPath("$.rides[0].kind").value("tractor")).andExpect(jsonPath("$.rides[0].seconds").value(600))
            .andExpect(jsonPath("$.rides[1].kind").value("other")).andExpect(jsonPath("$.rides[1].seconds").value(60));
        get(path + "month", chef).andExpect(jsonPath("$.days.length()").value(30));
        get(path + "year", chef).andExpect(jsonPath("$.days[0].day")
            .value(time.toLocalDate().withDayOfMonth(1).minusMonths(11).toString()));
        get(path + "ever", chef).andExpect(status().isBadRequest());

        // The sums stay when the account goes, also when the players are counted again.
        send(HttpMethod.DELETE, "/api/users/" + id, chef, "").andExpect(status().isNoContent());
        statistics.players(time.toLocalDate());
        get(path + "week", chef).andExpect(jsonPath("$.days[6].players").value(2))
            .andExpect(jsonPath("$.days[6].seconds").value(26 * 60));

        database.sql("update stat_day set day = day - 401").update();
        statistics.forgetOld();
        get(path + "week", chef).andExpect(jsonPath("$.since").isEmpty());
    }

    @Test
    void aVisitOverMidnightCountsOnBothDays() {
        Visits visits = new Visits(null, log, statistics);
        long minute = Duration.ofMinutes(1).toNanos();
        LocalDate today = LocalDate.now(Visits.ZONE);
        visits.look(Set.of(anna.id()), Map.of(), 0, today.minusDays(1).atTime(23, 58));
        database.sql("update admin_log set at = ?::timestamp at time zone 'Europe/Berlin'")
            .param(today.minusDays(1).atTime(23, 58)).update();
        visits.look(Set.of(anna.id()), Map.of(), 4 * minute, today.atTime(0, 2));
        assertThat(statistics.report("week", today).days().subList(5, 7)).extracting(Statistics.Day::players)
            .containsExactly(1, 1);
    }

    @Test
    void theLogTellsDetails() throws Exception {
        String id = "0123456789abcdef0123456789abcdef", path = "/api/notes/" + id,
            note = "{'id':'" + id + "','text':'A','x':1,'y':2,'street':'Hellweg','facing':'Norden',"
                + "'at':'2026-12-31T05:00:00Z','version':'1'}";
        database.sql("delete from note").update();
        for (String body : new String[] { note, note, note.replace("'A'", "'B'") }) {
            send(HttpMethod.PUT, path, chef, body).andExpect(status().isNoContent());
        }
        send(HttpMethod.DELETE, path, chef, "").andExpect(status().isNoContent());
        send(HttpMethod.DELETE, path, chef, "").andExpect(status().isNoContent());
        send(HttpMethod.PUT, "/api/weather", chef, "{'kind':'regen','minutes':30}").andExpect(status().isOk());
        send(HttpMethod.PUT, "/api/weather", chef, "{}").andExpect(status().isOk());
        send(HttpMethod.PUT, "/api/time", chef, "{'season':'winter','dayMinutes':1440}").andExpect(status().isOk());
        send(HttpMethod.PUT, "/api/time", chef, "{'dayMinutes':1440}").andExpect(status().isOk());
        assertThat(log.before(Long.MAX_VALUE, "admin", "chef", 50))
            .extracting(entry -> entry.action() + ":" + entry.detail())
            .containsExactly("time:- - 1440", "time:winter - 1440", "weather:null", "weather:regen 30",
                "note-deleted:Hellweg", "note-changed:Hellweg", "note:Hellweg");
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

    @Test
    void onlyAdminsGiveTaler() throws Exception {
        String gifts = "/api/users/" + anna.id() + "/gifts";
        send(HttpMethod.POST, gifts, mod, "{'coins':50}").andExpect(status().isForbidden());
        send(HttpMethod.POST, gifts, new Cookie(AccountController.COOKIE, accounts.open(anna)), "{'coins':50}")
            .andExpect(status().isForbidden());
        for (String coins : new String[] { "0", "-5", "10001" }) {
            send(HttpMethod.POST, gifts, chef, "{'coins':" + coins + "}").andExpect(status().isBadRequest());
        }
        send(HttpMethod.POST, "/api/users/0/gifts", chef, "{'coins':50}").andExpect(status().isNotFound());
        assertThat(accounts.gifted(anna.id())).isZero();

        send(HttpMethod.POST, gifts, chef, "{'coins':50}").andExpect(status().isNoContent());
        send(HttpMethod.POST, gifts, chef, "{'coins':20}").andExpect(status().isNoContent());
        get("/api/users?search=anna", chef).andExpect(jsonPath("$.users[0].gifted").value(70));
        get("/api/users?search=anna", mod).andExpect(jsonPath("$.users[0].gifted").value(0));
        get("/api/admin/log", chef).andExpect(jsonPath("$[0].action").value("gift"))
            .andExpect(jsonPath("$[0].target").value("Anna")).andExpect(jsonPath("$[0].detail").value("20"));
    }

    @Test
    void anAdminMayAlsoGiveThemselvesTaler() throws Exception {
        long self = database.sql("select id from account where name = 'Chef'").query(Long.class).single();
        send(HttpMethod.POST, "/api/users/" + self + "/gifts", chef, "{'coins':5}").andExpect(status().isNoContent());
        assertThat(accounts.gifted(self)).isEqualTo(5);
    }
}
