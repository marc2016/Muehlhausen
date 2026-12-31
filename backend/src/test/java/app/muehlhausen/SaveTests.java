package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.json.JsonMapper;

class SaveTests {

    private static final String CODE = "ABCDEFGH23456789", OTHER = "ZZZZZZZZZZZZZZZZ";

    @TempDir
    Path folder;

    private MockMvc start(int maxSaves) throws Exception {
        return MockMvcBuilders.standaloneSetup(new SaveController(new JsonMapper(), folder, maxSaves)).build();
    }

    private static ResultActions save(MockMvc server, String code, String game) throws Exception {
        return server.perform(put("/api/save").header("Save-Code", code).content(game));
    }

    @Test
    void savedGamesSurviveARestartAndDoNotRevealTheirCode() throws Exception {
        MockMvc server = start(10);
        save(server, CODE, "{\"x\":1}").andExpect(status().isNoContent());
        save(server, CODE, "{\"x\":2}").andExpect(status().isNoContent());

        start(10).perform(get("/api/save").header("Save-Code", CODE))
            .andExpect(status().isOk()).andExpect(content().json("{\"x\":2}"));
        try (Stream<Path> files = Files.list(folder)) {
            assertThat(files).singleElement().asString().doesNotContain(CODE);
        }
    }

    @Test
    void unknownCodesAnswer404() throws Exception {
        start(10).perform(get("/api/save").header("Save-Code", CODE)).andExpect(status().isNotFound());
    }

    @Test
    void whatIsNoSavedGameIsRefused() throws Exception {
        MockMvc server = start(10);
        save(server, "../../etc/passwd", "{}").andExpect(status().isBadRequest());
        save(server, CODE, "[]").andExpect(status().isBadRequest());
        save(server, CODE, "").andExpect(status().isBadRequest());
        save(server, CODE, "{\"x\":").andExpect(status().isBadRequest());
        save(server, CODE, "{\"x\":\"" + "a".repeat(16 * 1024) + "\"}").andExpect(status().is(413));
        try (Stream<Path> files = Files.list(folder)) {
            assertThat(files).isEmpty();
        }
    }

    @Test
    void aFullServerStillSavesTheGamesItHas() throws Exception {
        save(start(1), CODE, "{}").andExpect(status().isNoContent());
        MockMvc server = start(1);
        save(server, OTHER, "{}").andExpect(status().is(507));
        save(server, CODE, "{\"x\":3}").andExpect(status().isNoContent());
    }
}
