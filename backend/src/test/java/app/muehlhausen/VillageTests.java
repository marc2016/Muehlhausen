package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "muehlhausen.max-players=3")
class VillageTests {

    @LocalServerPort
    int port;

    @Autowired
    Accounts accounts;

    @Autowired
    Village village;

    @Autowired
    VillageTime time;

    @Autowired
    Avatars avatars;

    @Autowired
    JdbcClient database;

    private Accounts.Account account;

    private final List<Client> clients = new ArrayList<>();

    /** A player's browser, reduced to its connection. */
    static class Client extends TextWebSocketHandler {
        final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
        final BlockingQueue<CloseStatus> closed = new LinkedBlockingQueue<>();
        WebSocketSession session;

        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            messages.add(message.getPayload());
        }

        @Override
        public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
            closed.add(status);
        }

        void send(String message) throws Exception {
            session.sendMessage(new TextMessage(message));
        }

        String await(Predicate<String> wanted) throws Exception {
            long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
            while (true) {
                String message = messages.poll(end - System.nanoTime(), TimeUnit.NANOSECONDS);
                assertThat(message).as("the awaited message").isNotNull();
                if (wanted.test(message)) {
                    return message;
                }
            }
        }

        int id() throws Exception {
            return Integer.parseInt(await(m -> m.contains("\"welcome\"")).replaceAll("\\D", ""));
        }
    }

    private Client connect() throws Exception {
        return connect(account);
    }

    private Client connect(Accounts.Account player) throws Exception {
        return connectWith(player == null ? null : accounts.open(player));
    }

    private Client connectWith(String token) throws Exception {
        WebSocketHttpHeaders headers = new WebSocketHttpHeaders();
        if (token != null) {
            headers.add("Cookie", AccountController.COOKIE + "=" + token);
        }
        Client client = new Client();
        client.session = new StandardWebSocketClient()
            .execute(client, headers, URI.create("ws://localhost:" + port + "/api/play"))
            .get(5, TimeUnit.SECONDS);
        clients.add(client);
        return client;
    }

    @BeforeEach
    void register() {
        database.sql("delete from account").update();
        account = accounts.register("Anna", "password");
    }

    @AfterEach
    void leave() throws Exception {
        for (Client client : clients) {
            client.session.close();
        }
        // The places are free again only when the server has noticed.
        Thread.sleep(300);
    }

    private static String move(int x, int y, int side) {
        return "{\"type\":\"move\",\"x\":%d,\"y\":%d,\"side\":%d}".formatted(x, y, side);
    }

    private static Predicate<String> shows(int id, int x, int y, int side) {
        return m -> m.contains("{\"id\":%d,\"x\":%d.0,\"y\":%d.0,\"side\":%d}".formatted(id, x, y, side));
    }

    @Test
    void everybodyHearsWhatEverybodyLooksLike() throws Exception {
        avatars.set(account.id(), Map.of("skin", 4));
        Client anna = connect();
        int annaId = anna.id();
        anna.await(m -> m.contains("\"looks\"") && m.contains("{\"id\":%d,\"avatar\":{\"skin\":4}}".formatted(annaId)));

        Client ben = connect(accounts.register("Ben", "password"));
        int benId = ben.id();
        ben.await(m -> m.contains("{\"id\":%d,\"avatar\":{\"skin\":4}},{\"id\":%d}".formatted(annaId, benId)));

        village.dress(account.id(), Map.of("skin", 5));
        ben.await(m -> m.contains("{\"id\":%d,\"avatar\":{\"skin\":5}}".formatted(annaId)));
    }

    @Test
    void playersSeeEachOtherJump() throws Exception {
        Client anna = connect();
        int id = anna.id();
        anna.send(move(10, 20, 0).replace("}", ",\"jump\":true}"));
        anna.await(m -> m.contains("{\"id\":%d,\"x\":10.0,\"y\":20.0,\"side\":0,\"jump\":true}".formatted(id)));
        anna.send(move(10, 20, 0));
        anna.await(shows(id, 10, 20, 0));
    }

    @Test
    void playersSeeEachOtherComeMoveAndLeave() throws Exception {
        Client anna = connect();
        int annaId = anna.id();
        anna.send(move(10, 20, 0));
        anna.await(shows(annaId, 10, 20, 0));

        Client ben = connect();
        int benId = ben.id();
        ben.send(move(30, 40, 1));
        assertThat(ben.await(shows(benId, 30, 40, 1))).matches(shows(annaId, 10, 20, 0));
        anna.await(shows(benId, 30, 40, 1));

        anna.send(move(11, 21, 2));
        ben.await(shows(annaId, 11, 21, 2));

        String ride = "\"ride\":{\"vehicle\":7,\"angle\":-1.5,\"blue\":true,\"air\":true,\"work\":true,\"trailer\":8,\"trailerAngle\":0.25,"
            + "\"load\":{\"vehicle\":9,\"part\":0.5,\"turned\":true}}}";
        anna.send(move(12, 22, 2).replace("}", "," + ride));
        ben.await(m -> m.contains(ride));
        anna.send(move(13, 23, 2));
        ben.await(shows(annaId, 13, 23, 2));

        String gear = "\"gear\":{\"held\":7,\"on\":true,\"lamp\":true}}";
        anna.send(move(14, 24, 2).replace("}", "," + gear));
        ben.await(m -> m.contains(gear));

        String camp = "\"camp\":{\"x\":14.0,\"y\":2.5,\"tent\":2,\"colour\":4,\"fire\":true,\"bare\":true},\"pose\":4}";
        anna.send(move(15, 25, 2).replace("}", "," + camp));
        ben.await(m -> m.contains(camp));

        ben.session.close();
        anna.await(m -> !m.contains("\"id\":" + benId + ","));
    }

    @Test
    void everybodyHearsTheTimeAtTheStartAndWhenItChanges() throws Exception {
        Client anna = connect();
        anna.await(m -> m.contains("\"time\"") && m.contains("\"start\":null"));
        time.set("winter", 1_798_758_000_000L, 60);
        try {
            village.sendTime();
            anna.await(m -> m.contains("\"season\":\"winter\",\"start\":1798758000000"));
            connect().await(m -> m.contains("\"dayMinutes\":60"));
        } finally {
            time.set(null, null, 1440);
        }
    }

    @Test
    void onlyWhoIsSignedInGetsIn() {
        assertThatThrownBy(() -> connect(null)).hasStackTraceContaining("401");
    }

    @Test
    void whoIsBlockedHasToLeave() throws Exception {
        Client anna = connect(), ben = connect(accounts.register("Ben", "password"));
        anna.id();
        ben.id();
        village.disconnect(account.id());
        assertThat(anna.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(Village.SIGNED_OUT);
        ben.send(move(1, 2, 3));
        ben.await(m -> m.contains("\"players\""));
    }

    @Test
    void aFullVillageTurnsPlayersAway() throws Exception {
        for (int i = 0; i < 3; i++) {
            connect().id();
        }
        assertThat(connect().closed.poll(5, TimeUnit.SECONDS)).isEqualTo(Village.FULL);
    }

    @Test
    void aNewPasswordSendsOnlyOtherBrowsersAway() throws Exception {
        String here = accounts.open(account);
        Client other = connect(), own = connectWith(here), ben = connect(accounts.register("Ben", "password"));
        own.id();
        ben.id();
        village.disconnectOthers(account.id(), here);
        assertThat(other.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(Village.SIGNED_OUT);
        assertThat(own.closed.poll(300, TimeUnit.MILLISECONDS)).isNull();
        assertThat(ben.closed).isEmpty();
    }

    @Test
    void whoSendsFarTooMuchHasToLeave() throws Exception {
        Client anna = connect();
        anna.id();
        for (int i = 0; i < Village.MAX_MESSAGES; i++) {
            anna.send(move(i, 1, 0));
        }
        assertThat(anna.closed.poll(300, TimeUnit.MILLISECONDS)).isNull();
        anna.send(move(1, 1, 0));
        assertThat(anna.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(CloseStatus.POLICY_VIOLATION);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "hello", "null", "[]", "{}", "{\"type\":\"move\"}",
        "{\"type\":\"move\",\"x\":-1,\"y\":0,\"side\":0}",
        "{\"type\":\"move\",\"x\":\"NaN\",\"y\":0,\"side\":0}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":4}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"pose\":-1}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"camp\":{\"x\":1,\"y\":1}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"gear\":{\"held\":-1}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":-1,\"angle\":0}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":\"NaN\"}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0,\"trailer\":2}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0,\"load\":{\"vehicle\":2,\"part\":2}}}",
        "{\"type\":\"fly\",\"x\":1,\"y\":1,\"side\":0}",
    })
    void invalidMessagesCloseOnlyTheirOwnConnection(String message) throws Exception {
        Client good = connect();
        int id = good.id();
        Client bad = connect();
        bad.send(message);
        assertThat(bad.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(CloseStatus.BAD_DATA);
        good.send(move(1, 2, 3));
        good.await(shows(id, 1, 2, 3));
    }
}
