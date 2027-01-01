package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class TimeTests {

    private static final String REAL = "{'season':null,'start':null,'dayMinutes':1440}";
    /** 31 December 2026, 23:00. */
    private static final long START = 1_798_758_000_000L;

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    VillageTime time;

    @Autowired
    MockMvc server;

    private Account account;

    @BeforeEach
    void register() {
        database.sql("delete from account").update();
        account = accounts.register("Anna", "password");
        accounts.setRole(account.id(), Role.ADMIN);
    }

    @AfterEach
    void realTime() {
        time.set(null, null, 1440, null);
        time.setWeather(null, null);
    }

    private ResultActions send(String body) throws Exception {
        return server.perform(put("/api/time")
            .cookie(new Cookie(AccountController.COOKIE, accounts.open(account)))
            .contentType(MediaType.APPLICATION_JSON).content(body.replace('\'', '"')));
    }

    @Test
    void anAdminSetsTheTimeForGood() throws Exception {
        long before = System.currentTimeMillis();
        send("{'season':'sommer','start':%d,'dayMinutes':60,'snow':'taut'}".formatted(START))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.type").value("time"))
            .andExpect(jsonPath("$.clock.season").value("sommer"))
            .andExpect(jsonPath("$.clock.start").value(START))
            .andExpect(jsonPath("$.clock.dayMinutes").value(60))
            .andExpect(jsonPath("$.clock.snow").value("taut"));

        // What a server finds that starts with the same database.
        VillageTime.News news = new VillageTime(database).news();
        assertThat(news.clock()).isEqualTo(time.news().clock());
        assertThat(news.clock().since()).isBetween(before, news.now());

        send(REAL).andExpect(status().isOk());
        assertThat(new VillageTime(database).news().clock())
            .isEqualTo(new VillageTime.Clock(null, null, null, 1440, null));
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = "ADMIN", mode = EnumSource.Mode.EXCLUDE)
    void nobodyElseMay(Role role) throws Exception {
        accounts.setRole(account.id(), role);
        send(REAL).andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{}",
        "{'dayMinutes':60}",
        "{'season':'karneval','dayMinutes':1440}",
        "{'snow':'bunt','dayMinutes':1440}",
        "{'start':1798758000000,'dayMinutes':0}",
        "{'start':1798758000000,'dayMinutes':100000}",
        "{'start':-1,'dayMinutes':1440}",
        "{'start':99999999999999,'dayMinutes':1440}",
    })
    void valuesWithoutSenseAreRefused(String body) throws Exception {
        VillageTime.Clock before = time.news().clock();
        send(body).andExpect(status().isBadRequest());
        assertThat(time.news().clock()).isEqualTo(before);
    }

    private ResultActions sendWeather(String body) throws Exception {
        return server.perform(put("/api/weather")
            .cookie(new Cookie(AccountController.COOKIE, accounts.open(account)))
            .contentType(MediaType.APPLICATION_JSON).content(body.replace('\'', '"')));
    }

    @Test
    void anAdminSetsTheWeather() throws Exception {
        long before = System.currentTimeMillis();
        sendWeather("{'kind':'gewitter'}").andExpect(status().isOk())
            .andExpect(jsonPath("$.weather.kind").value("gewitter"))
            .andExpect(jsonPath("$.weather.until").doesNotExist());
        // Setting the time does not touch the weather, also after a restart.
        send(REAL).andExpect(jsonPath("$.weather.kind").value("gewitter"));
        VillageTime.Weather storm = new VillageTime(database).news().weather();
        assertThat(storm).isEqualTo(time.news().weather());
        assertThat(storm.since()).isBetween(before, System.currentTimeMillis());

        before = System.currentTimeMillis();
        sendWeather("{'kind':'regen','minutes':10}").andExpect(status().isOk());
        assertThat(time.news().weather().until()).isBetween(before + 600_000, System.currentTimeMillis() + 600_000);
        database.sql("update setting set weather_until = 1").update();
        assertThat(new VillageTime(database).news().weather()).isNull();

        sendWeather("{'kind':null}").andExpect(status().isOk());
        assertThat(new VillageTime(database).news().weather()).isNull();
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = "ADMIN", mode = EnumSource.Mode.EXCLUDE)
    void nobodyElseSetsTheWeather(Role role) throws Exception {
        accounts.setRole(account.id(), role);
        sendWeather("{'kind':'regen'}").andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{'kind':'hagel'}", "{'minutes':10}", "{'kind':'regen','minutes':0}", "{'kind':'regen','minutes':2000}",
    })
    void weatherWithoutSenseIsRefused(String body) throws Exception {
        sendWeather(body).andExpect(status().isBadRequest());
        assertThat(time.news().weather()).isNull();
    }
}
