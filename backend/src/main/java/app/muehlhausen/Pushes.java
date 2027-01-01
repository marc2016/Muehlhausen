package app.muehlhausen;

import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.Duration;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

/** Tells players on their own phones what their friends do while the game is closed. */
@Component
class Pushes {

    /** What a player wants to hear of. */
    record Wishes(boolean arrivals, boolean messages) {
    }

    /** What the browser shows. One with the same tag takes the place of the one before. */
    record Notice(String title, String body, String tag) {
    }

    private static final Logger log = LoggerFactory.getLogger(Pushes.class);
    /** The server sends requests only to the push services of the browsers, whatever address it is given. */
    private static final Pattern SERVICES = Pattern.compile(
        "fcm\\.googleapis\\.com|([a-z0-9-]+\\.)*push\\.apple\\.com"
            + "|([a-z0-9-]+\\.)*push\\.services\\.mozilla\\.com|([a-z0-9-]+\\.)*notify\\.windows\\.com");
    private static final int LONGEST_ENDPOINT = 1_000;
    /** Later it is no news any more that somebody came. */
    private static final Duration KEEP_ARRIVAL = Duration.ofMinutes(15);
    private static final Duration KEEP_MESSAGE = Duration.ofHours(12);

    private final JdbcClient database;
    private final TransactionTemplate transaction;
    private final JsonMapper json;
    private final Friends friends;
    private final PushClient client;
    private final long awayNanos;
    private final long started = System.nanoTime();
    /** When accounts left the village. After a start of the server all come back at once, so nobody was away longer. */
    private final Map<Long, Long> left = new ConcurrentHashMap<>();
    /** From one friend to another. */
    private final Throttle writing = new Throttle(10, Duration.ofMinutes(10));
    /** A flood is dropped instead of filling the memory. */
    private final ThreadPoolExecutor soon = new ThreadPoolExecutor(4, 4, 0, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(500), Thread.ofPlatform().name("push-", 0).daemon().factory());

    Pushes(JdbcClient database, TransactionTemplate transaction, JsonMapper json, Friends friends, PushClient client,
        @Value("${muehlhausen.push.away}") Duration away) {
        this.database = database;
        this.transaction = transaction;
        this.json = json;
        this.friends = friends;
        this.client = client;
        this.awayNanos = away.toNanos();
    }

    /** What the browser with this session wants to hear of, if anything. */
    Optional<Wishes> of(String token) {
        return database.sql("select arrivals, messages from push_device where session_hash = ?")
            .param(Secrets.hash(token))
            .query((row, number) -> new Wishes(row.getBoolean("arrivals"), row.getBoolean("messages"))).optional();
    }

    void add(String token, String endpoint, String publicKey, String secret, Wishes wishes) {
        byte[] point = decoded(publicKey);
        byte[] shared = decoded(secret);
        if (!isService(endpoint) || !PushCrypto.isValid(point, shared)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "push");
        }
        String session = Secrets.hash(token);
        transaction.executeWithoutResult(status -> {
            // The browser may have had another address, or another player.
            database.sql("delete from push_device where session_hash = ? or endpoint = ?").param(session)
                .param(endpoint).update();
            database.sql("""
                insert into push_device (session_hash, endpoint, public_key, secret, arrivals, messages)
                select token_hash, ?, ?, ?, ?, ? from session where token_hash = ? on conflict do nothing
                """).param(endpoint).param(point).param(shared).param(wishes.arrivals()).param(wishes.messages())
                .param(session).update();
        });
    }

    void remove(String token) {
        database.sql("delete from push_device where session_hash = ?").param(Secrets.hash(token)).update();
    }

    static boolean isService(String endpoint) {
        if (endpoint == null || endpoint.length() > LONGEST_ENDPOINT) {
            return false;
        }
        try {
            URI address = new URI(endpoint);
            return "https".equals(address.getScheme()) && address.getHost() != null && address.getPort() == -1
                && address.getRawUserInfo() == null && SERVICES.matcher(address.getHost()).matches();
        } catch (URISyntaxException e) {
            return false;
        }
    }

    private static byte[] decoded(String text) {
        try {
            return text == null ? new byte[0] : Base64.getUrlDecoder().decode(text);
        } catch (IllegalArgumentException e) {
            return new byte[0];
        }
    }

    /** Somebody is no longer in the village with any device. */
    void left(long account) {
        left.put(account, System.nanoTime());
    }

    /** Somebody came into the village. Those who are there see it themselves. */
    void came(long account, String name, Set<Long> present) {
        if (System.nanoTime() - left.getOrDefault(account, started) < awayNanos) {
            return;
        }
        later(() -> devices(account, present, "arrivals").forEach(device -> send(device,
            new Notice(name, "ist gerade ins Dorf gekommen.", "came-" + account), KEEP_ARRIVAL)));
    }

    /** Somebody wrote to their friends. Returns whether any of those who are not there hears of it. */
    boolean wrote(long account, String name, String text, Set<Long> present) {
        List<Receiver> devices = devices(account, present, "messages");
        Set<Long> readers = new HashSet<>();
        devices.forEach(device -> readers.add(device.account()));
        readers.removeIf(reader -> !writing.allows(List.of(account, reader)));
        List<Receiver> chosen = devices.stream().filter(device -> readers.contains(device.account())).toList();
        chosen.forEach(device -> later(() -> send(device, new Notice(name + " schreibt", text, null), KEEP_MESSAGE)));
        return !chosen.isEmpty();
    }

    private record Receiver(long account, PushClient.Device device) {
    }

    /** The devices of all who are friends both ways and not in the village. */
    private List<Receiver> devices(long account, Set<Long> present, String topic) {
        Set<Long> away = new HashSet<>(friends.mutual(account));
        away.removeAll(present);
        if (away.isEmpty()) {
            return List.of();
        }
        return database.sql("""
            select s.account_id, d.endpoint, d.public_key, d.secret from push_device d
                join session s on s.token_hash = d.session_hash join account a on a.id = s.account_id
            where s.account_id in (:away) and s.expires_at > now() and not a.blocked
                and case :topic when 'arrivals' then d.arrivals else d.messages end
            """).param("away", away).param("topic", topic)
            .query((row, number) -> new Receiver(row.getLong("account_id"), new PushClient.Device(
                row.getString("endpoint"), row.getBytes("public_key"), row.getBytes("secret")))).list();
    }

    private void send(Receiver receiver, Notice notice, Duration keep) {
        PushClient.Device device = receiver.device();
        try {
            int status = client.send(device, json.writeValueAsBytes(notice), keep);
            if (status == 404 || status == 410) {
                // The player has switched it off in the browser, or has deleted the app.
                database.sql("delete from push_device where endpoint = ?").param(device.endpoint()).update();
            } else if (status >= 300) {
                log.warn("{} answered a notification with {}", URI.create(device.endpoint()).getHost(), status);
            }
        } catch (IOException e) {
            log.warn("A notification was not sent: {}", Mailer.reason(e));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private void later(Runnable work) {
        try {
            soon.execute(() -> {
                try {
                    work.run();
                } catch (RuntimeException e) {
                    log.warn("A notification was not sent: {}", Mailer.reason(e));
                }
            });
        } catch (RejectedExecutionException e) {
            log.warn("Too many notifications at once, one was dropped");
        }
    }

    @PreDestroy
    void stop() {
        soon.shutdownNow();
    }
}
