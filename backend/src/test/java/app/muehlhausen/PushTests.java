package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

/** Ben's phone hears of Anna while his game is closed. */
@SpringBootTest(properties = "muehlhausen.push.away=0s")
@AutoConfigureMockMvc
class PushTests {

    private static final String PHONE = "https://web.push.apple.com/ben";

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    Friends friends;

    @Autowired
    Village village;

    @Autowired
    MockMvc server;

    @MockitoBean
    PushClient client;

    private Accounts.Account anna;
    private Accounts.Account ben;
    private String session;
    private final Map<String, WebSocketSession> games = new HashMap<>();

    @BeforeEach
    void register() throws Exception {
        database.sql("delete from account").update();
        anna = accounts.register("Anna", "password");
        ben = accounts.register("Ben", "password");
        session = accounts.open(ben);
        when(client.publicKey()).thenReturn("key");
        when(client.send(any(), any(), any())).thenReturn(201);
        friends.add(anna.id(), ben.id());
        friends.add(ben.id(), anna.id());
        subscribe(PHONE, true, true).andExpect(status().isNoContent());
    }

    @AfterEach
    void leave() {
        games.values().forEach(game -> village.afterConnectionClosed(game, CloseStatus.NORMAL));
    }

    private ResultActions subscribe(String endpoint, boolean arrivals, boolean messages) throws Exception {
        String key = PushCrypto.ENCODER.encodeToString(
            PushCrypto.point((ECPublicKey) PushCrypto.newKeys().getPublic()));
        return send(HttpMethod.PUT, """
            {"endpoint":"%s","key":"%s","secret":"BTBZMqHH6r4Tts7J_aSIgg","arrivals":%s,"messages":%s}
            """.formatted(endpoint, key, arrivals, messages));
    }

    private ResultActions send(HttpMethod method, String body) throws Exception {
        return server.perform(request(method, "/api/push").cookie(new Cookie(AccountController.COOKIE, session))
            .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private WebSocketSession enter(Accounts.Account account) throws Exception {
        WebSocketSession game = mock(WebSocketSession.class);
        when(game.getId()).thenReturn("push " + account.id());
        when(game.getAttributes()).thenReturn(
            new HashMap<>(Map.of(Village.ACCOUNT, account.id(), Village.NAME, account.name())));
        when(game.isOpen()).thenReturn(true);
        village.afterConnectionEstablished(game);
        games.put(account.name(), game);
        return game;
    }

    private static byte[] with(String text) {
        return argThat(it -> it != null && new String(it, StandardCharsets.UTF_8).contains(text));
    }

    private void hears(String text) throws Exception {
        verify(client, timeout(3000)).send(argThat(device -> device.endpoint().equals(PHONE)), with(text), any());
    }

    private void hearsNothing() throws Exception {
        verify(client, after(300).never()).send(any(), any(), any(Duration.class));
    }

    @Test
    void aFriendComesAndWrites() throws Exception {
        WebSocketSession game = enter(anna);
        hears("\"title\":\"Anna\",\"body\":\"ist gerade ins Dorf gekommen.\"");
        village.handleMessage(game, new TextMessage("{\"type\":\"tell\",\"text\":\"Kommst du?\"}"));
        hears("\"title\":\"Anna schreibt\",\"body\":\"Kommst du?\"");
        // So the message was not in vain.
        verify(game, never()).sendMessage(argThat(it -> it.getPayload().toString().contains("alone")));
        verify(game).sendMessage(argThat(it -> it.getPayload().toString().contains("told")));
    }

    @Test
    void whoeverIsThereNeedsNoPhone() throws Exception {
        enter(ben);
        enter(anna);
        hearsNothing();
    }

    @Test
    void onlyFriendsBothWaysHear() throws Exception {
        friends.remove(anna.id(), ben.id());
        enter(anna);
        hearsNothing();
    }

    @Test
    void playersChooseWhatTheyHearOf() throws Exception {
        subscribe(PHONE, false, true).andExpect(status().isNoContent());
        send(HttpMethod.GET, "").andExpect(jsonPath("$.on").value(true)).andExpect(jsonPath("$.key").value("key"))
            .andExpect(jsonPath("$.arrivals").value(false)).andExpect(jsonPath("$.messages").value(true));
        enter(anna);
        hearsNothing();
        send(HttpMethod.DELETE, "").andExpect(status().isNoContent());
        send(HttpMethod.GET, "").andExpect(jsonPath("$.on").value(false));
    }

    @Test
    void whoeverSignsOutHearsNothing() throws Exception {
        accounts.close(session);
        enter(anna);
        hearsNothing();
        send(HttpMethod.GET, "").andExpect(status().isUnauthorized());
    }

    @Test
    void aDeviceThatIsGoneIsForgotten() throws Exception {
        when(client.send(any(), any(), any())).thenReturn(410);
        enter(anna);
        hears("Anna");
        for (int i = 0; i < 100 && devices() > 0; i++) {
            Thread.sleep(20);
        }
        assertThat(devices()).isZero();
    }

    private long devices() {
        return database.sql("select count(*) from push_device").query(Long.class).single();
    }

    @Test
    void onlyPushServicesAreTaken() throws Exception {
        subscribe("https://localhost/", true, true).andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("push"));
    }
}
