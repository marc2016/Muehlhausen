package app.muehlhausen;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.PingMessage;
import org.springframework.web.socket.PongMessage;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Knows all players on the map and tells each of them where the others are. */
@Component
class Village extends TextWebSocketHandler {

    /** What a client sends when its player moved. */
    record Move(String type, Double x, Double y, Integer side, Ride ride, Gear gear, Camp camp, Integer pose, Boolean jump) {

        boolean valid() {
            return "move".equals(type) && inRange(x) && inRange(y) && side != null && side >= 0 && side <= 3
                && (ride == null || ride.valid()) && (gear == null || gear.valid())
                && (camp == null || camp.valid()) && (pose == null || pose >= 0 && pose < 100);
        }

        /** The server knows no map, only that no map is larger than this. */
        private static boolean inRange(Double value) {
            return value != null && value >= 0 && value <= 100_000;
        }
    }

    /** What a player drives, whether its blue lights are on or its machine works, the trailer behind it and the car on its bed. The games know what the numbers stand for. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Ride(Integer vehicle, Double angle, Boolean blue, Boolean air, Boolean work, Integer trailer, Double trailerAngle, Load load) {

        boolean valid() {
            return vehicle != null && isNumber(vehicle) && angle != null && isAngle(angle)
                && (trailer == null) == (trailerAngle == null)
                && (trailer == null || isNumber(trailer) && isAngle(trailerAngle))
                && (load == null || load.valid());
        }

        private static boolean isNumber(int value) {
            return value >= 0 && value < 100_000;
        }

        private static boolean isAngle(double value) {
            return Math.abs(value) <= 4;
        }
    }

    /** The device a player holds, whether it is in use, and whether their torch is on. The games know what the number stands for. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Gear(Integer held, Boolean on, Boolean lamp) {

        boolean valid() {
            return held == null || held >= 0 && held < 100;
        }
    }

    /** A car on a tow truck, how far it is up (from 0 to 1), and whether its front points to the back. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Load(Integer vehicle, Double part, Boolean turned) {

        boolean valid() {
            return vehicle != null && Ride.isNumber(vehicle) && part != null && part >= 0 && part <= 1;
        }
    }

    /** A player's tent, where it stands, whether the fire in front of it burns, and whether its table is without a stove. The games know the kinds and colours. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Camp(Double x, Double y, Integer tent, Integer colour, Boolean fire, Boolean bare) {

        boolean valid() {
            return Move.inRange(x) && Move.inRange(y) && tent != null && tent >= 0 && tent < 100
                && colour != null && colour >= 0 && colour < 100;
        }
    }

    /** What a client sends when its player fells, digs, plants or clears something. */
    record Change(String kind, Integer sort, Double x, Double y) {

        /** So far a player reaches, in the units of the map; they may have walked on meanwhile. */
        private static final double REACH = 80;

        boolean valid() {
            return Marks.valid(kind, sort) && Move.inRange(x) && Move.inRange(y);
        }

        boolean near(Position position) {
            return position != null && Math.hypot(position.x() - x, position.y() - y) < REACH;
        }
    }

    record Welcome(String type, int id) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Position(int id, double x, double y, int side, Ride ride, Gear gear, Camp camp, Integer pose, Boolean jump) {
    }

    record Players(String type, List<Position> players) {
    }

    /** A player and their avatar; whoever has not built one has none. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Look(int id, Map<String, Integer> avatar) {
    }

    record Looks(String type, List<Look> looks) {
    }

    private static final class Player {
        final int id;
        final WebSocketSession session;
        /** Empty until the player has said where they are. */
        volatile Position position;
        volatile Map<String, Integer> avatar;
        volatile long lastHeard = System.nanoTime();
        /** When the player last changed something. */
        volatile long lastChange = System.nanoTime() - CHANGE_NANOS;

        Player(int id, WebSocketSession session) {
            this.id = id;
            this.session = session;
        }
    }

    private static final Logger log = LoggerFactory.getLogger(Village.class);
    /** Tells the game that there is no room. The standard code 1013 arrives as a protocol error. */
    static final CloseStatus FULL = new CloseStatus(4000, "full");
    /** Tells the game that the player has to sign in again. */
    static final CloseStatus SIGNED_OUT = new CloseStatus(4001, "signed out");
    /** The attribute of a connection that holds the id of the player's account. */
    static final String ACCOUNT = "account";
    private static final int SEND_TIMEOUT_MILLIS = 5_000;
    private static final int SEND_BUFFER_BYTES = 64 * 1024;
    /** Nobody works faster than this. */
    private static final long CHANGE_NANOS = Duration.ofMillis(200).toNanos();
    private static final long SILENCE_NANOS = Duration.ofSeconds(60).toNanos();

    private final JsonMapper json;
    private final int maxPlayers;
    private final VillageTime time;
    private final Avatars avatars;
    private final Marks marks;
    private final Map<String, Player> players = new ConcurrentHashMap<>();
    private final AtomicInteger lastId = new AtomicInteger();
    /** The list that was sent last. Only the scheduler's thread uses it. */
    private List<Position> sent = List.of();
    private List<Look> sentLooks = List.of();

    Village(JsonMapper json, VillageTime time, Avatars avatars, Marks marks, @Value("${muehlhausen.max-players}") int maxPlayers) {
        this.json = json;
        this.time = time;
        this.avatars = avatars;
        this.marks = marks;
        this.maxPlayers = maxPlayers;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        Player player = new Player(lastId.incrementAndGet(),
            new ConcurrentWebSocketSessionDecorator(session, SEND_TIMEOUT_MILLIS, SEND_BUFFER_BYTES));
        player.avatar = avatars.of(accountOf(player)).orElse(null);
        boolean full;
        synchronized (players) {
            full = players.size() >= maxPlayers;
            if (!full) {
                players.put(session.getId(), player);
            }
        }
        if (full) {
            session.close(FULL);
            return;
        }
        send(player, new TextMessage(json.writeValueAsString(new Welcome("welcome", player.id))));
        send(player, timeMessage());
        for (Marks.News news : marks.all()) {
            send(player, new TextMessage(json.writeValueAsString(news)));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        Player player = players.get(session.getId());
        if (player == null) {
            return;
        }
        Move move = null;
        Change change = null;
        try {
            JsonNode content = json.readTree(message.getPayload());
            if ("mark".equals(content.path("type").asString(""))) {
                change = json.treeToValue(content, Change.class);
            } else {
                move = json.treeToValue(content, Move.class);
            }
        } catch (JacksonException e) {
            // Neither of them.
        }
        if (change != null && change.valid()) {
            player.lastHeard = System.nanoTime();
            change(player, change);
            return;
        }
        if (move == null || !move.valid()) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }
        player.lastHeard = System.nanoTime();
        player.position = new Position(player.id, move.x(), move.y(), move.side(), move.ride(), move.gear(),
            move.camp(), move.pose(), move.jump());
    }

    /** Tells everybody at once. What is too far away or too fast is left out. */
    private void change(Player player, Change change) {
        long now = System.nanoTime();
        if (now - player.lastChange < CHANGE_NANOS || !change.near(player.position)) {
            return;
        }
        player.lastChange = now;
        Marks.News news = marks.add(accountOf(player), change.kind(), change.sort(), change.x(), change.y());
        if (news == null) {
            return;
        }
        TextMessage message = new TextMessage(json.writeValueAsString(news));
        for (Player other : players.values()) {
            send(other, message);
        }
    }

    @Override
    protected void handlePongMessage(WebSocketSession session, PongMessage message) {
        Player player = players.get(session.getId());
        if (player != null) {
            player.lastHeard = System.nanoTime();
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable error) {
        // The connection is closed right after this.
        log.debug("Connection {} failed", session.getId(), error);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        players.remove(session.getId());
    }

    /** The accounts of all who are in the village. */
    Set<Long> present() {
        return players.values().stream().map(player -> (Long) player.session.getAttributes().get(ACCOUNT))
            .collect(Collectors.toSet());
    }

    int maxPlayers() {
        return maxPlayers;
    }

    /** Sends a player away whose account was blocked or deleted, or has a new password. */
    void disconnect(long account) {
        for (Player player : players.values()) {
            if (accountOf(player) == account) {
                close(player, SIGNED_OUT);
            }
        }
    }

    /** A player has changed their figure. */
    void dress(long account, Map<String, Integer> avatar) {
        for (Player player : players.values()) {
            if (accountOf(player) == account) {
                player.avatar = avatar;
            }
        }
    }

    private static long accountOf(Player player) {
        return (Long) player.session.getAttributes().get(ACCOUNT);
    }

    /** Tells everybody what everybody looks like, if that has changed or somebody came. */
    private void sendLooks() {
        List<Look> now = players.values().stream()
            .map(player -> new Look(player.id, player.avatar))
            .sorted((a, b) -> Integer.compare(a.id(), b.id()))
            .toList();
        if (now.equals(sentLooks)) {
            return;
        }
        sentLooks = now;
        TextMessage message = new TextMessage(json.writeValueAsString(new Looks("looks", now)));
        for (Player player : players.values()) {
            send(player, message);
        }
    }

    /** Tells everybody where everybody is, if that has changed. */
    @Scheduled(fixedRate = 100)
    void sendPositions() {
        // First, so that nobody is seen in the wrong clothes.
        sendLooks();
        List<Position> now = players.values().stream()
            .map(player -> player.position)
            .filter(Objects::nonNull)
            .sorted((a, b) -> Integer.compare(a.id(), b.id()))
            .toList();
        if (now.equals(sent)) {
            return;
        }
        sent = now;
        TextMessage message = new TextMessage(json.writeValueAsString(new Players("players", now)));
        for (Player player : players.values()) {
            // Whoever has just connected is in one of the next lists, and gets it then.
            if (player.position != null) {
                send(player, message);
            }
        }
    }

    /** Keeps connections open through proxies and drops those that no longer answer. */
    @Scheduled(fixedRate = 20_000)
    void ping() {
        for (Player player : players.values()) {
            if (System.nanoTime() - player.lastHeard > SILENCE_NANOS) {
                close(player, CloseStatus.SESSION_NOT_RELIABLE);
            } else {
                send(player, new PingMessage());
            }
        }
    }

    /**
     * Tells everybody the time in the village: at once when it was changed, and now and
     * then for clocks that run differently and for whoever joined during a change.
     */
    @Scheduled(fixedRate = 20_000)
    void sendTime() {
        TextMessage message = timeMessage();
        for (Player player : players.values()) {
            send(player, message);
        }
    }

    private TextMessage timeMessage() {
        return new TextMessage(json.writeValueAsString(time.news()));
    }

    private void send(Player player, WebSocketMessage<?> message) {
        try {
            player.session.sendMessage(message);
        } catch (IOException | RuntimeException e) {
            log.debug("Cannot reach player {}", player.id, e);
            close(player, CloseStatus.SESSION_NOT_RELIABLE);
        }
    }

    private void close(Player player, CloseStatus status) {
        players.values().remove(player);
        try {
            player.session.close(status);
        } catch (IOException | RuntimeException e) {
            log.debug("Cannot close the connection of player {}", player.id, e);
        }
    }
}
