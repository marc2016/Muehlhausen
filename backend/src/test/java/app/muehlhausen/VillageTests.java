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
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.locks.LockSupport;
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
    Friends friends;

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
        anna.await(m -> m.contains("\"looks\"") && m.contains("{\"id\":%d,\"account\":%d,\"name\":\"Anna\",\"avatar\":{\"skin\":4}}".formatted(annaId, account.id())));

        Accounts.Account benAccount = accounts.register("Ben", "password");
        Client ben = connect(benAccount);
        int benId = ben.id();
        ben.await(m -> m.contains("\"name\":\"Anna\",\"avatar\":{\"skin\":4}},{\"id\":%d,\"account\":%d,\"name\":\"Ben\"}".formatted(benId, benAccount.id())));

        village.dress(account.id(), Map.of("skin", 5));
        ben.await(m -> m.contains("\"name\":\"Anna\",\"avatar\":{\"skin\":5}}"));
    }

    @Test
    void everybodyHearsANewName() throws Exception {
        Client anna = connect();
        int id = anna.id();
        anna.await(m -> m.contains("{\"id\":%d,\"account\":%d,\"name\":\"Anna\"}".formatted(id, account.id())));
        village.rename(account.id(), "Annä");
        anna.await(m -> m.contains("{\"id\":%d,\"account\":%d,\"name\":\"Annä\"}".formatted(id, account.id())));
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
            + "\"load\":{\"vehicle\":9,\"part\":0.5,\"turned\":true},"
            + "\"pushed\":[{\"vehicle\":10,\"x\":5.5,\"y\":6.5,\"angle\":1.5}]}}";
        // The kind is only counted.
        anna.send(move(12, 22, 2).replace("}", ",\"drives\":\"tractor\"," + ride));
        ben.await(m -> m.contains(ride));
        assertThat(village.driving()).containsEntry(account.id(), "tractor");
        anna.send(move(13, 23, 2));
        ben.await(shows(annaId, 13, 23, 2));

        String gear = "\"gear\":{\"held\":7,\"on\":true,\"lamp\":true,\"flowers\":[6,7,6],\"toy\":3}}";
        anna.send(move(14, 24, 2).replace("}", "," + gear));
        ben.await(m -> m.contains(gear));

        String camp = "\"camp\":{\"x\":14.0,\"y\":2.5,\"tent\":2,\"colour\":4,\"fire\":true,\"bare\":true},\"pose\":4}";
        anna.send(move(15, 25, 2).replace("}", "," + camp));
        ben.await(m -> m.contains(camp));

        anna.send(move(16, 26, 2).replace("}", ",\"aboard\":" + benId + "}"));
        ben.await(m -> m.contains("\"y\":26.0,\"side\":2,\"aboard\":" + benId + "}"));

        String inside = "\"inside\":{\"x\":20.5,\"y\":60.0}}";
        anna.send(move(17, 27, 2).replace("}", "," + inside));
        ben.await(m -> m.contains(inside));
        String keg = "\"tent\":2,\"colour\":4,\"keg\":true},\"pose\":5}";
        anna.send(move(17, 27, 2).replace("}", ",\"camp\":{\"x\":14.0,\"y\":2.5," + keg));
        ben.await(m -> m.contains(keg));
        String horses = "\"horses\":{\"lead\":13,\"trailer\":8,\"inside\":[12,14]}}";
        anna.send(move(17, 27, 2).replace("}", "," + horses));
        ben.await(m -> m.contains(horses));

        String freight = "\"freight\":{\"loads\":[{\"trailer\":9,\"piles\":[1,1,2]}],\"deck\":11,\"rides\":[3,4]}}";
        anna.send(move(18, 28, 2).replace("}", "," + freight));
        ben.await(m -> m.contains(freight));

        ben.session.close();
        anna.await(m -> !m.contains("\"id\":" + benId + ","));
    }

    @Test
    void whatHappensFarAwayIsToldLessOften() throws Exception {
        Client anna = connect();
        int annaId = anna.id();
        anna.send(move(10, 20, 0));
        anna.await(shows(annaId, 10, 20, 0));
        Client ben = connect();
        int benId = ben.id();
        ben.send(move(30000, 40, 1));
        ben.await(shows(benId, 30000, 40, 1));
        anna.await(shows(benId, 30000, 40, 1));
        Thread.sleep(1100);
        anna.messages.clear();
        ben.messages.clear();

        for (int i = 1; i <= 12; i++) {
            anna.send(move(10 + i, 20, 0));
            Thread.sleep(110);
        }
        Thread.sleep(1300);
        List<String> near = new ArrayList<>();
        List<String> far = new ArrayList<>();
        anna.messages.drainTo(near);
        ben.messages.drainTo(far);
        near.removeIf(m -> !m.contains("\"players\""));
        far.removeIf(m -> !m.contains("\"players\""));
        // Anna sees herself move all the time; Ben, far away, hears of it about once a second.
        assertThat(near.size()).isGreaterThanOrEqualTo(8);
        assertThat(far.size()).isBetween(1, 4);
        assertThat(far.getLast()).matches(shows(annaId, 22, 20, 0));

        // Whoever comes near is told at once again.
        ben.send(move(40, 20, 1));
        anna.await(shows(benId, 40, 20, 1));
        ben.await(shows(benId, 40, 20, 1));
        ben.messages.clear();
        for (int i = 1; i <= 8; i++) {
            anna.send(move(22 + i, 20, 0));
            Thread.sleep(110);
        }
        Thread.sleep(300);
        far.clear();
        ben.messages.drainTo(far);
        far.removeIf(m -> !m.contains("\"players\""));
        assertThat(far.size()).isGreaterThanOrEqualTo(5);
    }

    @Test
    void everybodyHearsTheTimeAtTheStartAndWhenItChanges() throws Exception {
        Client anna = connect();
        anna.await(m -> m.contains("\"time\"") && m.contains("\"start\":null"));
        time.set("winter", 1_798_758_000_000L, 60, null);
        try {
            village.sendTime();
            anna.await(m -> m.contains("\"season\":\"winter\",\"start\":1798758000000"));
            connect().await(m -> m.contains("\"dayMinutes\":60"));
        } finally {
            time.set(null, null, 1440, null);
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

    private static String mark(String kind, int sort, int x, int y) {
        return "{\"type\":\"mark\",\"kind\":\"%s\",\"sort\":%d,\"x\":%d,\"y\":%d}".formatted(kind, sort, x, y);
    }

    private static Predicate<String> marks(String kind, int sort, int x, int y) {
        return m -> m.contains("\"kind\":\"%s\",\"sort\":%d,\"x\":%d.0,\"y\":%d.0,\"age\":".formatted(kind, sort, x, y));
    }

    private static long markId(String message) {
        return Long.parseLong(message.replaceAll(".*\"id\":(\\d+),\"kind.*", "$1"));
    }

    /** Sends a mark after the pause that the server wants between two. */
    private static void change(Client client, String mark) throws Exception {
        Thread.sleep(250);
        client.send(mark);
    }

    @Test
    void everybodySeesWhatAPlayerChanges() throws Exception {
        Client anna = connect();
        int id = anna.id();
        anna.await(m -> m.contains("\"marks\""));
        anna.send(move(1000, 1000, 0));
        anna.await(shows(id, 1000, 1000, 0));
        // Too far away, so the first that is heard of is the next one.
        change(anna, mark("felled", 0, 1200, 1000));
        change(anna, mark("felled", 0, 1010, 1000));
        String felled = anna.await(m -> m.contains("\"felled\""));
        assertThat(felled).matches(marks("felled", 0, 1010, 1000));

        // Whoever comes later sees it too, also after a restart.
        Client ben = connect(accounts.register("Ben", "password"));
        ben.await(marks("felled", 0, 1010, 1000));
        assertThat(new Marks(database).all().getFirst().marks())
            .anyMatch(mark -> mark.id() == markId(felled) && mark.age() < 60_000);

        // What is planted closes the hole.
        change(anna, mark("hole", 0, 990, 1010));
        long hole = markId(ben.await(marks("hole", 0, 990, 1010)));
        change(anna, mark("tree", 2, 990, 1011));
        String planted = ben.await(marks("tree", 2, 990, 1011));
        assertThat(planted).contains("\"gone\":[%d]".formatted(hole));

        // A planted tree that is felled starts anew.
        change(anna, mark("felled", 0, 990, 1011));
        assertThat(ben.await(marks("tree", 2, 990, 1011))).contains("\"gone\":[%d]".formatted(markId(planted)));
    }

    @Test
    void changesThatArriveTogetherAllCount() throws Exception {
        Client anna = connect();
        int id = anna.id();
        anna.send(move(1000, 3000, 0));
        anna.await(shows(id, 1000, 3000, 0));
        for (int i = 0; i < 3; i++) {
            anna.send(mark("cleared", 1, 1000 + 14 * i, 3000));
        }
        for (int i = 0; i < 3; i++) {
            anna.await(marks("cleared", 1, 1000 + 14 * i, 3000));
        }
    }

    @Test
    void whatWasClearedStaysClear() {
        Marks marks = new Marks(database);
        for (int i = 0; i < 300; i++) {
            assertThat(marks.add(account.id(), "cleared", 1, 14 * i, 8000).gone()).isEmpty();
        }
    }

    @Test
    void theOldestMarkGivesWay() {
        Marks marks = new Marks(database);
        long first = marks.add(account.id(), "hole", 0, 5000, 5000).marks().getFirst().id();
        assertThat(marks.add(account.id(), "hole", 0, 5001, 5000)).isNull();
        for (int i = 1; i < 5; i++) {
            assertThat(marks.add(account.id(), "hole", 0, 5000 + 50 * i, 5000).gone()).isEmpty();
        }
        assertThat(marks.add(account.id(), "hole", 0, 5500, 5000).gone()).containsExactly(first);
    }

    @Test
    void aBeerCanBeTakenOnce() {
        Marks marks = new Marks(database);
        long beer = marks.add(account.id(), "beer", 1, 7000, 7000).marks().getFirst().id();
        assertThat(marks.add(account.id(), "taken", 0, 7000, 7000).gone()).containsExactly(beer);
    }

    @Test
    void aHeapCanBeTakenOnceAndTellsWhatLiesInIt() {
        Marks marks = new Marks(database);
        Marks.Seen heap = marks.add(account.id(), "heap", 1234, 7500, 7000).marks().getFirst();
        assertThat(heap.sort()).isEqualTo(1234);
        assertThat(marks.add(account.id(), "taken", 0, 7500, 7000).gone()).containsExactly(heap.id());
        assertThat(marks.add(account.id(), "raked", 0, 7500, 7000).marks()).hasSize(1);
        assertThat(Marks.valid("heap", 2000)).isFalse();
        assertThat(Marks.valid("raked", 100)).isFalse();
    }

    @Test
    void whatWasTidiedCanBeTidiedAgain() {
        Marks marks = new Marks(database);
        long first = marks.add(account.id(), "tidied", 3, 7900, 7000).marks().getFirst().id();
        // A bin gets full again, so the newest time counts.
        assertThat(marks.add(account.id(), "tidied", 3, 7900, 7000).gone()).containsExactly(first);
    }

    @Test
    void cargoIsStackedAndTakenFromAbove() {
        Marks marks = new Marks(database);
        assertThat(marks.add(account.id(), "cargo", 3, 7700, 7000).marks()).hasSize(1);
        // The same level again is the same place.
        assertThat(marks.add(account.id(), "cargo", 4, 7700, 7000)).isNull();
        assertThat(marks.add(account.id(), "cargo", 83, 7700, 7000).marks()).hasSize(1);
        assertThat(marks.add(account.id(), "taken", 0, 7700, 7000).gone()).isEmpty();
        assertThat(marks.add(account.id(), "taken", 2, 7710, 7000).gone()).isEmpty();
        assertThat(marks.add(account.id(), "lifted", 0, 7700, 7000).marks()).hasSize(1);
        assertThat(marks.add(account.id(), "lifted", 1, 7700, 7000).marks()).hasSize(1);
        assertThat(marks.add(account.id(), "lifted", 1, 7700, 7000)).isNull();
        assertThat(marks.add(account.id(), "cargo", 163, 7700, 7000).marks()).hasSize(1);
        // Bales have numbers from 240 on, and stand at the same levels.
        assertThat(marks.add(account.id(), "cargo", 243, 7700, 7000)).isNull();
        assertThat(Marks.valid("cargo", 479)).isTrue();
        assertThat(Marks.valid("cargo", 480)).isFalse();
        assertThat(Marks.valid("lifted", 3)).isFalse();
    }

    @Test
    void theTopOfAStackCanBeTaken() {
        Marks marks = new Marks(database);
        long low = marks.add(account.id(), "cargo", 3, 7800, 7000).marks().getFirst().id();
        long high = marks.add(account.id(), "cargo", 83, 7800, 7000).marks().getFirst().id();
        assertThat(marks.add(account.id(), "taken", 2, 7800, 7000).gone()).containsExactly(high);
        // Right after it somebody takes the next one.
        assertThat(marks.add(account.id(), "taken", 1, 7800, 7000).gone()).containsExactly(low);
    }

    @Test
    void aFourthSnowmanTakesTheFirstAway() {
        Marks marks = new Marks(database);
        long first = marks.add(account.id(), "snowman", 0, 5000, 5000).marks().getFirst().id();
        for (int i = 1; i < 3; i++) {
            assertThat(marks.add(account.id(), "snowman", i, 5000 + 100 * i, 5000).gone()).isEmpty();
        }
        assertThat(marks.add(account.id(), "snowman", 1, 5300, 5000).gone()).containsExactly(first);
        assertThat(marks.add(account.id(), "grit", 0, 5300, 5000).marks()).hasSize(1);
    }

    @Test
    void sawdustTakesTheTrunkAway() {
        Marks marks = new Marks(database);
        marks.add(account.id(), "felled", 0, 6000, 6000);
        long trunk = marks.add(account.id(), "trunk", 0, 6000, 6000).marks().getFirst().id();
        assertThat(marks.add(account.id(), "sawdust", 0, 6000, 6000).gone()).containsExactly(trunk);
        assertThat(marks.all().getFirst().marks()).filteredOn(mark -> mark.x() == 6000)
            .extracting(Marks.Seen::kind).containsExactly("felled", "sawdust");
    }

    @Test
    void manyToysStartInOnePlace() {
        Marks marks = new Marks(database);
        long first = marks.add(account.id(), "toy", 0, 6000, 6000).marks().getFirst().id();
        for (int i = 1; i < 8; i++) {
            assertThat(marks.add(account.id(), "toy", i, 6000, 6000).gone()).isEmpty();
        }
        assertThat(marks.add(account.id(), "toy", 9, 6000, 6000).gone()).containsExactly(first);
    }

    @Test
    void manyLanternsStartInOnePlace() {
        Marks marks = new Marks(database);
        long first = marks.add(account.id(), "lantern", 0, 6000, 6000).marks().getFirst().id();
        for (int i = 1; i < 20; i++) {
            assertThat(marks.add(account.id(), "lantern", i % 6, 6000, 6000).gone()).isEmpty();
        }
        assertThat(marks.add(account.id(), "lantern", 0, 6000, 6000).gone()).containsExactly(first);
    }

    @Test
    void oldMarksAreForgotten() {
        database.sql("insert into mark (account_id, kind, sort, x, y, created_at) values (?, 'felled', 0, 7000, 7000, now() - interval '25 hours')")
            .param(account.id()).update();
        Marks marks = new Marks(database);
        assertThat(marks.all().getFirst().marks()).noneMatch(mark -> mark.x() == 7000);
        assertThat(marks.add(account.id(), "felled", 0, 7000, 7000)).isNotNull();
        assertThat(database.sql("select count(*) from mark where x = 7000").query(Long.class).single()).isEqualTo(1);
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

    private static String kick(long ball, int x, int y, int u, String more) {
        return "{\"type\":\"kick\",\"ball\":%d,\"x\":%d,\"y\":%d,\"u\":%d,\"v\":0%s}".formatted(ball, x, y, u, more);
    }

    private static Predicate<String> ball(long ball, int x, int by) {
        return m -> m.contains("\"balls\"") && m.contains("\"ball\":%d,\"x\":%d.0".formatted(ball, x))
            && m.contains("\"by\":" + by);
    }

    @Test
    void playersShareTheFootballs() throws Exception {
        Client anna = connect();
        Client ben = connect(accounts.register("Ben", "password"));
        int id = anna.id();
        int other = ben.id();
        anna.send(move(1000, 1000, 0));
        ben.send(move(1100, 1000, 0));
        anna.await(shows(other, 1100, 1000, 0));
        // Too far away, so the first that is heard of is the next one.
        anna.send(kick(-1, 1700, 1000, 200, ""));
        anna.send(kick(-1, 1010, 1000, 200, ""));
        String first = ben.await(m -> m.contains("\"ball\":-1,"));
        assertThat(first).matches(ball(-1, 1010, id));

        // The ball of an account is there for others once its owner has put it down.
        ben.send(kick(account.id(), 1001, 1000, 0, ""));
        // Each connection has a thread of its own: Ben's turn is over when his next kick is heard.
        ben.send(kick(-2, 1011, 1000, 200, ""));
        anna.await(ball(-2, 1011, other));
        anna.send(kick(account.id(), 1002, 1000, 0, ""));
        assertThat(ben.await(m -> m.contains("\"ball\":%d,".formatted(account.id())))).matches(ball(account.id(), 1002, id));
        ben.send(kick(account.id(), 1003, 1000, 90, ""));
        anna.await(ball(account.id(), 1003, other));
        // Only its owner picks it up.
        ben.send(kick(account.id(), 1004, 1000, 0, ",\"gone\":true"));
        anna.send(kick(account.id(), 1005, 1000, 0, ",\"gone\":true"));
        ben.await(m -> m.contains("\"gone\":true") && ball(account.id(), 1005, id).test(m));

        // Whoever comes later hears of the ball that is still away.
        Client late = connect(accounts.register("Cem", "password"));
        String all = late.await(m -> m.contains("\"balls\""));
        assertThat(all).matches(ball(-1, 1010, id)).contains("\"all\":true").doesNotContain("1005.0");
    }

    @Test
    void whoKicksTooOftenIsNotHeard() throws Exception {
        Client anna = connect();
        int id = anna.id();
        anna.send(move(1000, 1000, 0));
        anna.await(shows(id, 1000, 1000, 0));
        for (int i = 0; i <= Village.MAX_KICKS; i++) {
            anna.send(kick(-2, 1000 + i, 1000, 0, ""));
        }
        anna.await(ball(-2, 1000 + Village.MAX_KICKS - 1, id));
        Client late = connect(accounts.register("Ben", "password"));
        assertThat(late.await(m -> m.contains("\"balls\""))).matches(ball(-2, 1000 + Village.MAX_KICKS - 1, id));
    }

    private static String toss(int x, int u) {
        return "{\"type\":\"throw\",\"x\":%d,\"y\":1000,\"u\":%d,\"v\":0}".formatted(x, u);
    }

    private static Predicate<String> thrown(int by, int x, int u) {
        return ("{\"type\":\"thrown\",\"by\":%d,\"x\":%d.0,\"y\":1000.0,\"u\":%d.0,\"v\":0.0}").formatted(by, x, u)::equals;
    }

    @Test
    void playersNearbySeeSnowballs() throws Exception {
        Client anna = connect(), ben = connect(accounts.register("Ben", "password"));
        int id = anna.id(), other = ben.id();
        anna.send(move(1000, 1000, 0));
        ben.send(move(1100, 1000, 0));
        anna.await(shows(other, 1100, 1000, 0));
        // Too far away, so the first that is heard of is the next one.
        anna.send(toss(1121, 160));
        anna.send(toss(1010, 160));
        assertThat(ben.await(m -> m.contains("\"thrown\""))).matches(thrown(id, 1010, 160));
        // Whoever throws hears nothing of their own snowball.
        ben.send(toss(1100, -160));
        assertThat(anna.await(m -> m.contains("\"thrown\""))).matches(thrown(other, 1100, -160));
    }

    @Test
    void whoThrowsTooOftenIsNotSeen() throws Exception {
        Client anna = connect(), ben = connect(accounts.register("Ben", "password"));
        int id = anna.id(), other = ben.id();
        anna.send(move(1000, 1000, 0));
        ben.send(move(1100, 1000, 0));
        anna.await(shows(other, 1100, 1000, 0));
        for (int i = 0; i <= Village.MAX_THROWS; i++) {
            anna.send(toss(1000, i + 1));
        }
        anna.send(say("fertig"));
        ben.await(thrown(id, 1000, Village.MAX_THROWS));
        assertThat(ben.await(m -> m.contains("\"thrown\"") || m.contains("\"said\""))).contains("\"said\"");
    }

    private static String say(String text) {
        return "{\"type\":\"say\",\"text\":\"%s\"}".formatted(text);
    }

    private static String said(Accounts.Account account, String name, String text) {
        return "{\"type\":\"said\",\"account\":%d,\"name\":\"%s\",\"text\":\"%s\"}".formatted(account.id(), name, text);
    }

    @Test
    void aMessageThatIsTooLongClosesTheConnection() throws Exception {
        Client anna = connect();
        anna.send(say("x".repeat(Chat.LONGEST)));
        anna.await(m -> m.contains("\"said\""));
        anna.send(say("x".repeat(Chat.LONGEST + 1)));
        assertThat(anna.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(CloseStatus.BAD_DATA);
    }

    @Test
    void everybodyReadsWhatAPlayerWrites() throws Exception {
        Client anna = connect(), ben = connect(accounts.register("Ben", "password"));
        // Only who is in the village already gets what is written.
        ben.id();
        anna.send(say("  Hallo\\n\\u202e <b>Ben</b> "));
        anna.await(said(account, "Anna", "Hallo <b>Ben</b>")::equals);
        ben.await(said(account, "Anna", "Hallo <b>Ben</b>")::equals);
        // The name of now, and nothing of a message without anything to see.
        accounts.rename(account.id(), "Annika");
        anna.send(say(" \\u200b "));
        anna.send(say("da"));
        assertThat(ben.await(m -> m.contains("\"said\""))).isEqualTo(said(account, "Annika", "da"));
    }

    private static String tell(String text) {
        return say(text).replace("say", "tell");
    }

    private static String told(Accounts.Account account, String name, String text) {
        return said(account, name, text).replace("said", "told");
    }

    private static final Predicate<String> WRITTEN = m -> m.contains("\"told\"") || m.contains("\"said\"");

    @Test
    void onlyFriendsBothWaysReadWhatIsWrittenToFriends() throws Exception {
        Accounts.Account second = accounts.register("Ben", "password"), third = accounts.register("Cem", "password");
        friends.add(account.id(), second.id());
        friends.add(second.id(), account.id());
        Client anna = connect(), ben = connect(second), cem = connect(third);
        ben.id();
        cem.id();
        // One side is not enough, whichever it is.
        friends.add(account.id(), third.id());
        anna.send(tell("eins"));
        ben.await(told(account, "Anna", "eins")::equals);
        friends.remove(account.id(), third.id());
        friends.add(third.id(), account.id());
        anna.send(tell("zwei"));
        ben.await(told(account, "Anna", "zwei")::equals);
        // It ends as soon as one of them does not want it any more.
        friends.remove(second.id(), account.id());
        anna.send(tell("drei"));
        anna.await("{\"type\":\"unsaid\",\"reason\":\"alone\",\"minutes\":0}"::equals);
        anna.send(say("alle"));
        assertThat(ben.await(WRITTEN)).isEqualTo(said(account, "Anna", "alle"));
        assertThat(cem.await(WRITTEN)).isEqualTo(said(account, "Anna", "alle"));
    }

    @Test
    void theWriterSeesItOnAllDevices() throws Exception {
        Accounts.Account other = accounts.register("Ben", "password");
        friends.add(account.id(), other.id());
        friends.add(other.id(), account.id());
        Client anna = connect(), phone = connect(), ben = connect(other);
        phone.id();
        ben.id();
        anna.send(tell("Hallo"));
        for (Client one : List.of(anna, phone, ben)) {
            assertThat(one.await(WRITTEN)).isEqualTo(told(account, "Anna", "Hallo"));
        }
    }

    @Test
    void theRulesOfTheChatHoldAmongFriends() throws Exception {
        Accounts.Account other = accounts.register("Ben", "password");
        friends.add(account.id(), other.id());
        friends.add(other.id(), account.id());
        Client anna = connect(), ben = connect(other);
        ben.id();
        for (int i = 0; i < Chat.MOST; i++) {
            anna.send(i % 2 == 0 ? say("a") : tell("b"));
        }
        anna.send(tell("zu viel"));
        anna.await("{\"type\":\"unsaid\",\"reason\":\"fast\",\"minutes\":0}"::equals);
        accounts.setMuted(other.id(), 60);
        ben.send(tell("stumm"));
        ben.await("{\"type\":\"unsaid\",\"reason\":\"muted\",\"minutes\":60}"::equals);
    }

    @Test
    void nobodyWritesTooFastNotEvenOnTwoDevices() throws Exception {
        Client anna = connect(), phone = connect(), ben = connect(accounts.register("Ben", "password"));
        for (int i = 0; i < Chat.MOST; i++) {
            (i % 2 == 0 ? anna : phone).send(say("Nummer " + i));
            ben.await(said(account, "Anna", "Nummer " + i)::equals);
        }
        phone.send(say("zu viel"));
        phone.await("{\"type\":\"unsaid\",\"reason\":\"fast\",\"minutes\":0}"::equals);
        ben.send(say("ich darf"));
        assertThat(ben.await(m -> m.contains("\"said\""))).contains("ich darf");
    }

    @Test
    void whoIsMutedReadsButDoesNotWrite() throws Exception {
        Accounts.Account other = accounts.register("Ben", "password");
        Client anna = connect(), ben = connect(other);
        // The connection is open a little before the village knows him.
        ben.id();
        accounts.setMuted(account.id(), 60);
        village.hush(account.id());
        ben.await("{\"type\":\"hush\",\"account\":%d}".formatted(account.id())::equals);
        anna.send(say("Hallo"));
        anna.await("{\"type\":\"unsaid\",\"reason\":\"muted\",\"minutes\":60}"::equals);
        ben.send(say("Ruhe"));
        assertThat(anna.await(m -> m.contains("\"said\""))).isEqualTo(said(other, "Ben", "Ruhe"));
        assertThat(ben.await(m -> m.contains("\"said\""))).isEqualTo(said(other, "Ben", "Ruhe"));
        // It ends by itself.
        database.sql("update account set muted_until = now() - interval '1 second'").update();
        anna.send(say("wieder da"));
        ben.await(said(account, "Anna", "wieder da")::equals);
    }

    @Test
    void messagesAreCleanedButEmojisStay() {
        String family = "\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc67";
        assertThat(Chat.clean("Grüße \u2764\ufe0f " + family)).isEqualTo("Grüße \u2764\ufe0f " + family);
        assertThat(Chat.clean("a\0\tb\u2028c")).isEqualTo("a b c");
        assertThat(Chat.clean("x" + "\u0335".repeat(50) + "y")).isEqualTo("x\u0335\u0335y");
        assertThat(Chat.clean("\u200d\u3164")).isEmpty();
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
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"gear\":{\"held\":1000}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"gear\":{\"held\":1,\"flowers\":[-1]}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"gear\":{\"held\":1,\"toy\":100}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":-1,\"angle\":0}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":\"NaN\"}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0,\"trailer\":2}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0,\"pushed\":[{\"vehicle\":2}]}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0,\"load\":{\"vehicle\":2,\"part\":2}}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"aboard\":0}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"ride\":{\"vehicle\":1,\"angle\":0},\"aboard\":2}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"inside\":{\"x\":1}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"horses\":{\"trailer\":1}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"horses\":{\"trailer\":1,\"inside\":[1,2,3,4,5]}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"freight\":{\"deck\":1}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"freight\":{\"deck\":1,\"rides\":[1,2,3]}}",
        "{\"type\":\"move\",\"x\":1,\"y\":1,\"side\":0,\"freight\":{\"loads\":[{\"trailer\":1}]}}",
        "{\"type\":\"mark\"}",
        "{\"type\":\"say\"}", "{\"type\":\"tell\"}",
        "{\"type\":\"kick\"}",
        "{\"type\":\"throw\"}",
        "{\"type\":\"throw\",\"x\":1,\"y\":1,\"u\":0,\"v\":-301}",
        "{\"type\":\"kick\",\"ball\":-1,\"x\":1,\"y\":1,\"u\":501,\"v\":0}",
        "{\"type\":\"mark\",\"kind\":\"house\",\"sort\":0,\"x\":1,\"y\":1}",
        "{\"type\":\"mark\",\"kind\":\"tree\",\"sort\":-1,\"x\":1,\"y\":1}",
        "{\"type\":\"mark\",\"kind\":\"tree\",\"sort\":0,\"x\":-1,\"y\":1}",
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

    @Test
    void aMessageOnItsWayDoesNotHideWhyAConnectionCloses() throws Exception {
        AtomicBoolean busy = new AtomicBoolean(true);
        Thread sender = Thread.ofPlatform().start(() -> {
            while (busy.get()) {
                village.sendTime();
                LockSupport.parkNanos(20_000);
            }
        });
        try {
            for (int i = 0; i < 50; i++) {
                Client bad = connect();
                bad.send("nonsense");
                assertThat(bad.closed.poll(5, TimeUnit.SECONDS)).isEqualTo(CloseStatus.BAD_DATA);
            }
        } finally {
            busy.set(false);
            sender.join();
        }
    }

    @Test
    void aGiftArrivesAtOnceOrAtTheNextVisit() throws Exception {
        accounts.give(account.id(), 30);
        Client anna = connect();
        anna.await(m -> m.equals("{\"type\":\"gifts\",\"gifts\":30}"));
        village.give(account.id(), accounts.give(account.id(), 20));
        anna.await(m -> m.equals("{\"type\":\"gifts\",\"gifts\":50}"));
    }

    private static Plots.Till till(Integer... plots) {
        return new Plots.Till("till", List.of(plots));
    }

    @Test
    void keepsTheSoilOfTheFields() throws Exception {
        database.sql("delete from plot").update();
        Client anna = connect();
        anna.send(move(1000, 1000, 0));
        anna.send("{\"type\":\"till\",\"plots\":[62,62,0,5,200,62,0,5]}");
        // Only what is near the player counts.
        assertThat(anna.await(m -> m.contains("\"plots\""))).contains("\"plots\":[62,62,0,5,0]");
        Client ben = connect();
        ben.await(m -> m.contains("\"plots\":[62,62,0,5,"));
    }

    @Autowired
    org.springframework.jdbc.core.JdbcTemplate template;

    @Autowired
    org.springframework.transaction.support.TransactionTemplate transaction;

    @Test
    void leavesGrowingCropsAlone() {
        database.sql("delete from plot").update();
        Plots plots = new Plots(template, transaction);
        long now = System.currentTimeMillis(), sown = now - Plots.RIPE + 60_000;
        assertThat(plots.till(0, 0, till(1, 1, Plots.SOWN, 0), sown)).isNotNull();
        assertThat(plots.till(0, 0, till(1, 1, 0, 0), now)).isNull();
        assertThat(plots.till(0, 0, till(1, 1, 3, 0), now + 120_000)).isNotNull();
        // Another server finds the same.
        assertThat(new Plots(template, transaction).all().getFirst().plots().subList(0, 4)).containsExactly(1L, 1L, 3L, 0L);
    }

    @Test
    void forgetsSoilThatIsOver() {
        database.sql("delete from plot").update();
        Plots plots = new Plots(template, transaction);
        long now = System.currentTimeMillis();
        plots.till(0, 0, till(1, 1, 0, 0), now - Plots.RIPE - 60_000);
        plots.till(0, 0, till(2, 1, Plots.SOWN, 0), now - Plots.RIPE - 60_000);
        plots.tidy();
        assertThat(database.sql("select x from plot").query(Integer.class).list()).containsExactly(2);
    }

    @Test
    void refusesSoilThatNoGameKnows() {
        assertThat(till(1, 1, 3, 31).valid()).isTrue();
        assertThat(till(1, 1, 4, 0).valid()).isFalse();
        assertThat(till(1, 1, 0, 32).valid()).isFalse();
        assertThat(till(1, 1, 0).valid()).isFalse();
        assertThat(till(-1, 1, 0, 0).valid()).isFalse();
    }

    @Test
    void knowsHowFullTrailersAre() {
        Loads loads = new Loads();
        loads.haul(new Loads.Haul("haul", 7, 0, 0.75));
        assertThat(loads.haul(new Loads.Haul("haul", 7, 0, 0.75)).loads().getFirst().amount()).isEqualTo(1);
        // Beets do not go on top of grain.
        assertThat(loads.haul(new Loads.Haul("haul", 7, 2, 0.5)).loads().getFirst().what()).isZero();
        assertThat(loads.haul(new Loads.Haul("haul", 7, 0, -1.0)).loads().getFirst().amount()).isZero();
        assertThat(loads.all().loads()).isEmpty();
        assertThat(new Loads.Haul("haul", 7, 0, 1.5).valid()).isFalse();
    }
}
