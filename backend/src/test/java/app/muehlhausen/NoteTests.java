package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@SpringBootTest
class NoteTests {

    private static final String CODE = "correct-horse-battery";
    private static final String FIRST = "0123456789abcdef0123456789abcdef";
    private static final String SECOND = "fedcba9876543210fedcba9876543210";

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    AdminLog log;

    MockMvc mvc;

    @BeforeEach
    void start() {
        database.sql("delete from note").update();
        mvc = server(CODE);
    }

    private MockMvc server(String code) {
        return MockMvcBuilders
            .standaloneSetup(new NoteController(database, new AdminCode(code), accounts, log))
            .setControllerAdvice(new Refusal.Answer())
            .build();
    }

    private static String note(String id, String text, String at) {
        return """
            {"id":"%s","text":"%s","x":512.5,"y":830,"street":"Hellweg","facing":"Norden","at":"%s","version":"1.2.3"}
            """.formatted(id, text, at);
    }

    private static MockHttpServletRequestBuilder save(String id, String body) {
        return put("/api/notes/" + id).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    @Test
    void keepsNotesInOrderAndAcrossARestart() throws Exception {
        mvc.perform(get("/api/notes").header("Admin-Code", CODE))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(save(FIRST, note(FIRST, "Später", "2026-12-31T05:00:00Z")).header("Admin-Code", CODE))
            .andExpect(status().isNoContent());
        // Saved twice, as after a lost answer.
        for (int i = 0; i < 2; i++) {
            mvc.perform(save(SECOND, note(SECOND, "Hier fehlt eine Bank", "2026-12-31T04:00:00.123Z"))
                .header("Admin-Code", CODE)).andExpect(status().isNoContent());
        }
        server(CODE).perform(get("/api/notes").header("Admin-Code", CODE))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].id").value(SECOND))
            .andExpect(jsonPath("$[0].text").value("Hier fehlt eine Bank"))
            .andExpect(jsonPath("$[0].x").value(512.5))
            .andExpect(jsonPath("$[0].at").value("2026-12-31T04:00:00.123Z"))
            .andExpect(jsonPath("$[1].text").value("Später"));

        mvc.perform(delete("/api/notes/" + FIRST).header("Admin-Code", CODE)).andExpect(status().isNoContent());
        mvc.perform(get("/api/notes").header("Admin-Code", CODE)).andExpect(jsonPath("$.length()").value(1));
    }

    private static String pictured(String picture) {
        return note(FIRST, "x", "2026-12-31T05:00:00Z").replace("\"version\"",
            "\"picture\":\"" + picture + "\",\"version\"");
    }

    @Test
    void keepsAPictureForAdminsOnly() throws Exception {
        byte[] jpeg = { (byte) 0xff, (byte) 0xd8, (byte) 0xff, 1, 2, 3 };
        String picture = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(jpeg),
            address = "/api/notes/" + FIRST + "/picture";
        mvc.perform(save(FIRST, pictured(picture)).header("Admin-Code", CODE)).andExpect(status().isNoContent());
        mvc.perform(get("/api/notes").header("Admin-Code", CODE))
            .andExpect(jsonPath("$[0].picture").value(address));
        mvc.perform(get(address).header("Admin-Code", CODE))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.IMAGE_JPEG))
            .andExpect(content().bytes(jpeg));
        mvc.perform(get(address)).andExpect(status().isForbidden());
        mvc.perform(get("/api/notes/" + SECOND + "/picture").header("Admin-Code", CODE))
            .andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "https://example.org/a.jpg", "data:image/jpeg;base64,?", "data:image/jpeg;base64,AAAA",
        "data:image/svg+xml;base64,/9j/" })
    void refusesWhatIsNoPicture(String picture) throws Exception {
        mvc.perform(save(FIRST, pictured(picture)).header("Admin-Code", CODE)).andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "wrong", "correct-horse-battery-", "Mühlhausen" })
    void refusesOtherCodes(String code) throws Exception {
        assertRefused(mvc, code);
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "wrong" })
    void refusesEverybodyWithoutAConfiguredCode(String code) throws Exception {
        assertRefused(server(""), code);
    }

    private void assertRefused(MockMvc server, String code) throws Exception {
        server.perform(get("/api/notes").header("Admin-Code", code)).andExpect(status().isForbidden());
        server.perform(save(FIRST, note(FIRST, "x", "2026-12-31T05:00:00Z")).header("Admin-Code", code))
            .andExpect(status().isForbidden());
        server.perform(delete("/api/notes/" + FIRST).header("Admin-Code", code)).andExpect(status().isForbidden());
        server.perform(get("/api/notes")).andExpect(status().isForbidden());
        assertThat(database.sql("select count(*) from note").query(Integer.class).single()).isZero();
    }

    @Test
    void anAdminNeedsNoCodeAndOtherPlayersAreRefused() throws Exception {
        database.sql("delete from account").update();
        Accounts.Account anna = accounts.register("Anna", "password");
        Cookie session = new Cookie(AccountController.COOKIE, accounts.open(anna));
        accounts.setRole(anna.id(), Accounts.Role.MODERATOR);
        mvc.perform(get("/api/notes").cookie(session)).andExpect(status().isForbidden());
        accounts.setRole(anna.id(), Accounts.Role.ADMIN);
        mvc.perform(get("/api/notes").cookie(session)).andExpect(status().isOk());
        server("").perform(get("/api/notes").cookie(session)).andExpect(status().isOk());
    }

    @Test
    void guessingTheCodeEndsAndLeavesAdminsAlone() throws Exception {
        for (int i = 0; i < 100; i++) {
            mvc.perform(get("/api/notes").header("Admin-Code", "wrong")).andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/notes").header("Admin-Code", CODE)).andExpect(status().isTooManyRequests());
        mvc.perform(get("/api/notes")).andExpect(status().isForbidden());

        database.sql("delete from account").update();
        Accounts.Account anna = accounts.register("Anna", "password");
        accounts.setRole(anna.id(), Accounts.Role.ADMIN);
        mvc.perform(get("/api/notes").cookie(new Cookie(AccountController.COOKIE, accounts.open(anna))))
            .andExpect(status().isOk());
    }

    @Test
    void refusesBadNotes() throws Exception {
        String good = note(FIRST, "x", "2026-12-31T05:00:00Z");
        for (String bad : new String[] { "{}", "nothing", good.replace("\"x\",", "\"a\\u0000\","), good.replace("\"x\",", "\" \","),
            good.replace("\"x\",", "\"" + "x".repeat(2001) + "\","), note(SECOND, "x", "2026-12-31T05:00:00Z") }) {
            mvc.perform(save(FIRST, bad).header("Admin-Code", CODE)).andExpect(status().isBadRequest());
        }
        mvc.perform(save("draft", note("draft", "x", "2026-12-31T05:00:00Z")).header("Admin-Code", CODE))
            .andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = { "short", "with spaces in it", "Mühlhausen-ist-schön" })
    void doesNotStartWithAnUnusableCode(String code) {
        assertThatThrownBy(() -> server(code)).hasMessageContaining("MUEHLHAUSEN_ADMIN_CODE");
    }
}
