package app.muehlhausen;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.io.IOException;
import java.time.Duration;
import java.util.Comparator;
import java.util.HashMap;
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
import org.springframework.web.socket.adapter.standard.StandardWebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Knows all players on the map and tells each of them where the others are. */
@Component
class Village extends TextWebSocketHandler {

    /** What a client sends when its player moved. `aboard` is the id of the player in whose vehicle they ride along, `drives` the kind of their own. The others are not told that kind, it is only counted. */
    record Move(String type, Double x, Double y, Integer side, Ride ride, Gear gear, Camp camp, Integer pose, Boolean jump, Integer aboard, Horses horses, Inside inside, Freight freight, String drives) {

        boolean valid() {
            return "move".equals(type) && inRange(x) && inRange(y) && side != null && side >= 0 && side <= 3
                && (ride == null || ride.valid()) && (gear == null || gear.valid())
                && (camp == null || camp.valid()) && (pose == null || pose >= 0 && pose < 100)
                // Nobody drives and rides along at once.
                && (aboard == null || aboard > 0 && ride == null)
                && (horses == null || horses.valid())
                && (inside == null || inside.valid())
                && (freight == null || freight.valid());
        }

        /** The server knows no map, only that no map is larger than this. */
        static boolean inRange(Double value) {
            return value != null && value >= 0 && value <= 100_000;
        }
    }

    /** What a player drives, whether its blue lights are on or its machine works, the trailer behind it, the car on its bed and the vehicles it pushes aside. The games know what the numbers stand for. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Ride(Integer vehicle, Double angle, Boolean blue, Boolean air, Boolean work, Integer trailer, Double trailerAngle, Load load, List<Pushed> pushed) {

        boolean valid() {
            return vehicle != null && isNumber(vehicle) && angle != null && isAngle(angle)
                && (trailer == null) == (trailerAngle == null)
                && (trailer == null || isNumber(trailer) && isAngle(trailerAngle))
                && (load == null || load.valid())
                && (pushed == null || pushed.size() <= 8 && pushed.stream().allMatch(one -> one != null && one.valid()));
        }

        private static boolean isNumber(int value) {
            return value >= 0 && value < 100_000;
        }

        private static boolean isAngle(double value) {
            return Math.abs(value) <= 4;
        }
    }

    /** A vehicle that a player pushes aside, and where it is now. */
    record Pushed(Integer vehicle, Double x, Double y, Double angle) {

        boolean valid() {
            return vehicle != null && Ride.isNumber(vehicle) && Move.inRange(x) && Move.inRange(y)
                && angle != null && Ride.isAngle(angle);
        }
    }

    /** The device a player holds, whether it is in use, whether their torch is on, the flowers in their bouquet, and which toy it is. The games know what the numbers stand for. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Gear(Integer held, Boolean on, Boolean lamp, List<Integer> flowers, Integer toy) {

        boolean valid() {
            return (held == null || held >= 0 && held < 1000)
                && (toy == null || toy >= 0 && toy < 100)
                && (flowers == null || flowers.size() <= 12 && flowers.stream().allMatch(one -> one != null && one >= 0 && one < 1000));
        }
    }

    /** A car on a tow truck, how far it is up (from 0 to 1), and whether its front points to the back. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Load(Integer vehicle, Double part, Boolean turned) {

        boolean valid() {
            return vehicle != null && Ride.isNumber(vehicle) && part != null && part >= 0 && part <= 1;
        }
    }

    /** The horse a player leads, and the trailer they opened last or pull with the horses in it. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Horses(Integer lead, Integer trailer, List<Integer> inside) {

        boolean valid() {
            return (lead == null || Ride.isNumber(lead)) && (trailer == null) == (inside == null)
                && (trailer == null || Ride.isNumber(trailer) && inside.size() <= 4
                    && inside.stream().allMatch(horse -> horse != null && Ride.isNumber(horse)));
        }
    }

    /** Where a player is in the room behind the door in front of which they stand on the map. */
    record Inside(Double x, Double y) {

        boolean valid() {
            return Move.inRange(x) && Move.inRange(y);
        }
    }

    /** What a player has in open trailers and in a wheelbarrow, and the trailer with a ramp they loaded last or pull with the vehicles on it. The games know what the piles are. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Freight(List<Load> loads, Integer deck, List<Integer> rides) {

        record Load(Integer trailer, List<Integer> piles) {

            boolean valid() {
                return trailer != null && Ride.isNumber(trailer) && piles != null && piles.size() <= 8
                    && piles.stream().allMatch(pile -> pile != null && pile >= 0 && pile < 100);
            }
        }

        boolean valid() {
            return (loads == null || loads.size() <= 3 && loads.stream().allMatch(load -> load != null && load.valid()))
                && (deck == null) == (rides == null)
                && (deck == null || Ride.isNumber(deck) && rides.size() <= 2
                    && rides.stream().allMatch(ride -> ride != null && Ride.isNumber(ride)));
        }
    }

    /** A player's tent, where it stands, whether the fire in front of it burns, whether its table is without a stove, and whether a cask stands beside it. The games know the kinds and colours. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Camp(Double x, Double y, Integer tent, Integer colour, Boolean fire, Boolean bare, Boolean keg) {

        boolean valid() {
            return Move.inRange(x) && Move.inRange(y) && tent != null && tent >= 0 && tent < 100
                && colour != null && colour >= 0 && colour < 100;
        }
    }

    /** What a client sends when its player fells, digs, plants or clears something, or puts a toy on the water. */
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

    /** What a client sends when its player throws a snowball: from where, and how fast in units per second. */
    record Toss(String type, Double x, Double y, Double u, Double v) {

        boolean valid() {
            return Move.inRange(x) && Move.inRange(y) && isSpeed(u) && isSpeed(v);
        }

        boolean near(Position position) {
            return position != null && Math.hypot(x - position.x(), y - position.y()) < THROWN_FROM;
        }

        private static boolean isSpeed(Double value) {
            return value != null && Math.abs(value) <= FASTEST_THROW;
        }
    }

    /** What the games nearby get of it. */
    record Thrown(String type, int by, double x, double y, double u, double v) {
    }

    record Welcome(String type, int id) {
    }

    /** How many Taler admins ever gave the player. Whoever knows of fewer has just been given some. */
    record Gifts(String type, long gifts) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Position(int id, double x, double y, int side, Ride ride, Gear gear, Camp camp, Integer pose, Boolean jump, Integer aboard, Horses horses, Inside inside, Freight freight) {
    }

    record Players(String type, List<Position> players) {
    }

    /** A player, their account, which stays the same, their nickname and their avatar; whoever has not built one has none. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Look(int id, long account, String name, Map<String, Integer> avatar) {
    }

    record Looks(String type, List<Look> looks) {
    }

    private static final class Player {
        final int id;
        final WebSocketSession session;
        /** Empty until the player has said where they are. */
        volatile Position position;
        /** The kind of vehicle that the player drives, if any. */
        volatile String drives;
        volatile Map<String, Integer> avatar;
        /** The nickname of the account, which everybody sees above the figure. */
        volatile String name;
        volatile long lastHeard = System.nanoTime();
        /** When the next change is due at the usual pace. */
        volatile long nextChange = System.nanoTime();
        /** The messages since then. Only the connection's own thread counts them. */
        long countedSince = lastHeard;
        /** The list of positions this player got last, and when. Only the scheduler's thread uses them. */
        List<Position> got = List.of();
        long gotAt;
        int messages;
        /** And the kicks among them. */
        int kicks;
        /** And the snowballs. */
        int throwing;
        /** And what was done on the fields. */
        int working;

        Player(int id, WebSocketSession session) {
            this.id = id;
            this.session = session;
            this.name = (String) session.getAttributes().get(NAME);
        }

        boolean isTooFast() {
            long now = System.nanoTime();
            if (now - countedSince > COUNTED_NANOS) {
                countedSince = now;
                messages = 0;
                kicks = 0;
                throwing = 0;
                working = 0;
            }
            return ++messages > MAX_MESSAGES;
        }
    }

    private static final Logger log = LoggerFactory.getLogger(Village.class);
    /** Tells the game that there is no room. The standard code 1013 arrives as a protocol error. */
    static final CloseStatus FULL = new CloseStatus(4000, "full");
    /** Tells the game that the player has to sign in again. */
    static final CloseStatus SIGNED_OUT = new CloseStatus(4001, "signed out");
    /** Tells the game that this account is in the village too often already. */
    static final CloseStatus TOO_MANY = new CloseStatus(4002, "too many");
    /** Enough for a phone, a tablet, a computer and a few forgotten tabs. */
    static final int MAX_PER_ACCOUNT = 5;
    /** A game sends ten messages a second at most. After a pause of the network many can come at once. */
    static final int MAX_MESSAGES = 1_000;
    /** Whoever dribbles touches the ball a few times a second. */
    static final int MAX_KICKS = 100;
    /** Forming a snowball takes nearly half a second. */
    static final int MAX_THROWS = 40;
    /** A game tells of its work on the fields twice a second, and of two loads at the same time. */
    static final int MAX_WORK = 100;
    /** So far from their last known place somebody can throw, 15 metres, and so fast. */
    private static final double THROWN_FROM = 120;
    private static final double FASTEST_THROW = 300;
    private static final long COUNTED_NANOS = Duration.ofSeconds(10).toNanos();
    /** The attribute of a connection that holds the id of the player's account. */
    static final String ACCOUNT = "account";
    /** The attribute that holds the nickname of the account when the connection was opened. */
    static final String NAME = "name";
    /** The attribute that holds the hash of the session with which it was opened. */
    static final String SESSION = "session";
    private static final int SEND_TIMEOUT_MILLIS = 5_000;
    /**
     * So long a message that is just being sent may keep the reason of a close waiting.
     * Tomcat gives it only 50 ms and tries again every 50 ms, so the game often never got it.
     */
    private static final String CLOSE_TIMEOUT = "org.apache.tomcat.websocket.ABNORMAL_SESSION_CLOSE_SEND_TIMEOUT";
    private static final long CLOSE_TIMEOUT_MILLIS = 1_000;
    private static final int SEND_BUFFER_BYTES = 64 * 1024;
    /** Nobody works faster than this. */
    private static final long CHANGE_NANOS = Duration.ofMillis(200).toNanos();
    /** Messages may be held up on their way and then arrive together; so far ahead of that pace is fine. */
    private static final long CHANGE_AHEAD_NANOS = Duration.ofMillis(800).toNanos();
    /** Players within so many units of the map, 500 metres, are told about each other at once. */
    private static final double NEAR = 4000;
    /** What happens further away is told after this time at the latest. */
    private static final long FAR_NANOS = Duration.ofSeconds(1).toNanos();
    private static final long SILENCE_NANOS = Duration.ofSeconds(60).toNanos();
    /** Whoever has not answered the last ping is probably gone, such as a phone that changed its network. */
    private static final long DOUBT_NANOS = Duration.ofSeconds(25).toNanos();

    private final JsonMapper json;
    private final int maxPlayers;
    private final VillageTime time;
    private final Avatars avatars;
    private final Marks marks;
    private final Chat chat;
    private final Friends friends;
    private final Balls balls;
    private final Plots plots;
    private final Loads loads;
    private final Accounts accounts;
    private final Pushes pushes;
    private final Map<String, Player> players = new ConcurrentHashMap<>();
    private final AtomicInteger lastId = new AtomicInteger();
    /** The list that was sent last. Only the scheduler's thread uses it. */
    private List<Position> sent = List.of();
    private TextMessage sentMessage;
    private List<Look> sentLooks = List.of();

    Village(JsonMapper json, VillageTime time, Avatars avatars, Marks marks, Chat chat, Friends friends, Balls balls,
        Plots plots, Loads loads, Accounts accounts, Pushes pushes,
        @Value("${muehlhausen.max-players}") int maxPlayers) {
        this.json = json;
        this.time = time;
        this.avatars = avatars;
        this.marks = marks;
        this.chat = chat;
        this.friends = friends;
        this.balls = balls;
        this.plots = plots;
        this.loads = loads;
        this.accounts = accounts;
        this.pushes = pushes;
        this.maxPlayers = maxPlayers;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        if (session instanceof StandardWebSocketSession standard) {
            standard.getNativeSession().getUserProperties().put(CLOSE_TIMEOUT, CLOSE_TIMEOUT_MILLIS);
        }
        Player player = new Player(lastId.incrementAndGet(),
            new ConcurrentWebSocketSessionDecorator(session, SEND_TIMEOUT_MILLIS, SEND_BUFFER_BYTES));
        player.avatar = avatars.of(accountOf(player)).orElse(null);
        CloseStatus refusal = null;
        Player gone = null;
        boolean isBack;
        synchronized (players) {
            List<Player> own = players.values().stream().filter(other -> accountOf(other) == accountOf(player)).toList();
            isBack = own.isEmpty();
            if (own.size() >= MAX_PER_ACCOUNT) {
                long now = System.nanoTime();
                gone = own.stream().filter(other -> now - other.lastHeard > DOUBT_NANOS)
                    .max(Comparator.comparingLong(other -> now - other.lastHeard)).orElse(null);
                refusal = gone == null ? TOO_MANY : null;
                if (gone != null) {
                    players.values().remove(gone);
                }
            }
            if (refusal == null && players.size() >= maxPlayers) {
                refusal = FULL;
            }
            if (refusal == null) {
                players.put(session.getId(), player);
            }
        }
        if (gone != null) {
            close(gone, CloseStatus.SESSION_NOT_RELIABLE);
        }
        if (refusal != null) {
            session.close(refusal);
            return;
        }
        if (isBack) {
            pushes.came(accountOf(player), player.name, present());
        }
        send(player, new TextMessage(json.writeValueAsString(new Welcome("welcome", player.id))));
        send(player, timeMessage());
        send(player, new TextMessage(json.writeValueAsString(balls.all())));
        long gifts = accounts.gifted(accountOf(player));
        if (gifts > 0) {
            send(player, giftsMessage(gifts));
        }
        send(player, new TextMessage(json.writeValueAsString(loads.all())));
        for (Plots.News news : plots.all()) {
            send(player, new TextMessage(json.writeValueAsString(news)));
        }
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
        if (player.isTooFast()) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        Move move = null;
        Change change = null;
        Chat.Say say = null;
        boolean toFriends = false;
        Balls.Kick kick = null;
        Toss toss = null;
        Plots.Till till = null;
        Loads.Haul haul = null;
        try {
            JsonNode content = json.readTree(message.getPayload());
            if ("mark".equals(content.path("type").asString(""))) {
                change = json.treeToValue(content, Change.class);
            } else if ("say".equals(content.path("type").asString(""))
                || "tell".equals(content.path("type").asString(""))) {
                toFriends = "tell".equals(content.path("type").asString(""));
                say = json.treeToValue(content, Chat.Say.class);
            } else if ("kick".equals(content.path("type").asString(""))) {
                kick = json.treeToValue(content, Balls.Kick.class);
            } else if ("throw".equals(content.path("type").asString(""))) {
                toss = json.treeToValue(content, Toss.class);
            } else if ("till".equals(content.path("type").asString(""))) {
                till = json.treeToValue(content, Plots.Till.class);
            } else if ("haul".equals(content.path("type").asString(""))) {
                haul = json.treeToValue(content, Loads.Haul.class);
            } else {
                move = json.treeToValue(content, Move.class);
            }
        } catch (JacksonException e) {
            // None of them.
        }
        if (change != null && change.valid()) {
            player.lastHeard = System.nanoTime();
            change(player, change);
            return;
        }
        if (say != null && say.valid()) {
            player.lastHeard = System.nanoTime();
            if (toFriends) {
                tellFriends(player, say.text());
            } else {
                say(player, say.text());
            }
            return;
        }
        if (kick != null && kick.valid()) {
            player.lastHeard = System.nanoTime();
            kick(player, kick);
            return;
        }
        if (toss != null && toss.valid()) {
            player.lastHeard = System.nanoTime();
            toss(player, toss);
            return;
        }
        if (till != null && till.valid()) {
            player.lastHeard = System.nanoTime();
            till(player, till);
            return;
        }
        if (haul != null && haul.valid()) {
            player.lastHeard = System.nanoTime();
            if (++player.working <= MAX_WORK) {
                tellAll(loads.haul(haul));
            }
            return;
        }
        if (move == null || !move.valid()) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }
        player.lastHeard = System.nanoTime();
        player.drives = move.ride() == null ? null : move.drives();
        player.position = new Position(player.id, move.x(), move.y(), move.side(), move.ride(), move.gear(),
            move.camp(), move.pose(), move.jump(), move.aboard(), move.horses(), move.inside(), move.freight());
    }

    /** Tells everybody at once. What is too far away or too fast is left out. */
    private void change(Player player, Change change) {
        long now = System.nanoTime();
        if (player.nextChange - now > CHANGE_AHEAD_NANOS || !change.near(player.position)) {
            return;
        }
        player.nextChange = now + Math.max(0, player.nextChange - now) + CHANGE_NANOS;
        Marks.News news = marks.add(accountOf(player), change.kind(), change.sort(), change.x(), change.y());
        if (news == null) {
            return;
        }
        TextMessage message = new TextMessage(json.writeValueAsString(news));
        for (Player other : players.values()) {
            send(other, message);
        }
    }

    /** Tells everybody at once. What is too far away or too often is left out. */
    private void kick(Player player, Balls.Kick kick) {
        Position position = player.position;
        if (++player.kicks > MAX_KICKS || position == null || !kick.near(position.x(), position.y())) {
            return;
        }
        Balls.News news = balls.kick(accountOf(player), player.id, kick);
        if (news != null) {
            tellAll(news);
        }
    }

    /** Tells everybody at once. What is too far away or too often is left out. */
    private void till(Player player, Plots.Till till) {
        Position position = player.position;
        if (++player.working > MAX_WORK || position == null) {
            return;
        }
        Plots.News news = plots.till(position.x(), position.y(), till);
        if (news != null) {
            tellAll(news);
        }
    }

    /** Tells the others nearby. The game of the player who throws shows it already. */
    private void toss(Player player, Toss toss) {
        if (++player.throwing > MAX_THROWS || !toss.near(player.position)) {
            return;
        }
        TextMessage message = new TextMessage(json.writeValueAsString(
            new Thrown("thrown", player.id, toss.x(), toss.y(), toss.u(), toss.v())));
        for (Player other : players.values()) {
            Position position = other.position;
            if (other != player && position != null
                && Math.hypot(position.x() - toss.x(), position.y() - toss.y()) < NEAR) {
                send(other, message);
            }
        }
    }

    private void say(Player player, String text) {
        switch (chat.say("said", accountOf(player), text)) {
            case Chat.Said said -> tellAll(said);
            case Chat.Unsaid unsaid -> send(player, new TextMessage(json.writeValueAsString(unsaid)));
            case null -> {
                // Nothing is left of it.
            }
        }
    }

    /** Only friends both ways get it, on their phones if they are not there, and the writer on all devices. */
    private void tellFriends(Player player, String text) {
        long account = accountOf(player);
        Chat.Answer answer = chat.say("told", account, text);
        if (answer == null) {
            return;
        }
        if (answer instanceof Chat.Said) {
            Set<Long> readers = friends.mutual(account);
            List<Player> there = players.values().stream().filter(other -> readers.contains(accountOf(other))).toList();
            boolean isPushed = pushes.wrote(account, player.name, ((Chat.Said) answer).text(), present());
            if (!there.isEmpty() || isPushed) {
                TextMessage message = new TextMessage(json.writeValueAsString(answer));
                there.forEach(other -> send(other, message));
                players.values().stream().filter(other -> accountOf(other) == account)
                    .forEach(own -> send(own, message));
                return;
            }
            answer = new Chat.Unsaid("unsaid", "alone", 0);
        }
        send(player, new TextMessage(json.writeValueAsString(answer)));
    }

    /** Takes what a player wrote out of all games. */
    void hush(long account) {
        tellAll(new Chat.Hush("hush", account));
    }

    private void tellAll(Object news) {
        TextMessage message = new TextMessage(json.writeValueAsString(news));
        for (Player player : players.values()) {
            send(player, message);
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
        Player player = players.remove(session.getId());
        if (player != null) {
            noteLeaving(player);
        }
    }

    private void noteLeaving(Player player) {
        if (!present().contains(accountOf(player))) {
            pushes.left(accountOf(player));
        }
    }

    /** The accounts of all who are in the village. */
    Set<Long> present() {
        return players.values().stream().map(player -> (Long) player.session.getAttributes().get(ACCOUNT))
            .collect(Collectors.toSet());
    }

    /** What they drive, by account. */
    Map<Long, String> driving() {
        Map<Long, String> driving = new HashMap<>();
        for (Player player : players.values()) {
            String drives = player.drives;
            if (drives != null) {
                driving.put(accountOf(player), drives);
            }
        }
        return driving;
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

    /** Sends away a player's other browsers after a new password, but not the one with this session. */
    void disconnectOthers(long account, String token) {
        String kept = Secrets.hash(token);
        for (Player player : players.values()) {
            if (accountOf(player) == account && !kept.equals(player.session.getAttributes().get(SESSION))) {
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

    /** An admin has given an account another nickname. */
    void rename(long account, String name) {
        for (Player player : players.values()) {
            if (accountOf(player) == account) {
                player.name = name;
            }
        }
    }

    /** An admin gave a player Taler; they have this many gifts now. */
    void give(long account, long gifts) {
        TextMessage message = giftsMessage(gifts);
        for (Player player : players.values()) {
            if (accountOf(player) == account) {
                send(player, message);
            }
        }
    }

    private TextMessage giftsMessage(long gifts) {
        return new TextMessage(json.writeValueAsString(new Gifts("gifts", gifts)));
    }

    private static long accountOf(Player player) {
        return (Long) player.session.getAttributes().get(ACCOUNT);
    }

    /** Tells everybody the names of all and what they look like, if that has changed or somebody came. */
    private void sendLooks() {
        List<Look> now = players.values().stream()
            .map(player -> new Look(player.id, accountOf(player), player.name, player.avatar))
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
        if (!now.equals(sent)) {
            sent = now;
            sentMessage = new TextMessage(json.writeValueAsString(new Players("players", now)));
        }
        long time = System.nanoTime();
        for (Player player : players.values()) {
            // Whoever has just connected is in one of the next lists, and gets it then.
            if (player.position == null || player.got == sent) {
                continue;
            }
            // What happens far away is told only now and then; nobody sees it move.
            if (time - player.gotAt < FAR_NANOS && !concerns(player, sent)) {
                continue;
            }
            player.got = sent;
            player.gotAt = time;
            send(player, sentMessage);
        }
    }

    /** Has somebody come or gone, or has anybody near this player changed, since the player's last list? */
    private static boolean concerns(Player player, List<Position> now) {
        List<Position> got = player.got;
        if (got.size() != now.size()) {
            return true;
        }
        Position own = player.position;
        for (int i = 0; i < now.size(); i++) {
            Position after = now.get(i);
            Position before = got.get(i);
            if (after.id() != before.id()) {
                return true;
            }
            if (!after.equals(before) && (isNear(own, after) || isNear(own, before))) {
                return true;
            }
        }
        return false;
    }

    private static boolean isNear(Position a, Position b) {
        return Math.abs(a.x() - b.x()) < NEAR && Math.abs(a.y() - b.y()) < NEAR;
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
        if (players.values().remove(player)) {
            noteLeaving(player);
        }
        try {
            player.session.close(status);
        } catch (IOException | RuntimeException e) {
            log.debug("Cannot close the connection of player {}", player.id, e);
        }
    }
}
