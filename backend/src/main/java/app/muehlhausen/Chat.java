package app.muehlhausen;

import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Decides whether a player may write, and cleans what they write. Keeps no message. */
@Component
class Chat {

    /** What a client sends when its player writes, as `say` to all or as `tell` to friends. */
    record Say(String text) {

        boolean valid() {
            return text != null && text.length() <= LONGEST;
        }
    }

    sealed interface Answer {
    }

    /** For everybody, or as `told` for friends. The account stays the same after a new connection or a new name. */
    record Said(String type, long account, String name, String text) implements Answer {
    }

    /** For the writer only: why nobody gets the message, and for how long that holds. */
    record Unsaid(String type, String reason, long minutes) implements Answer {
    }

    /** Tells the games to remove what this account wrote. */
    record Hush(String type, long account) {
    }

    private record Writer(String name, long mutedMinutes) {
    }

    static final int LONGEST = 200;
    /** So many messages of an account go through within the while below. */
    static final int MOST = 5;
    private static final long WHILE_NANOS = Duration.ofSeconds(10).toNanos();

    private final JdbcClient database;
    /** When each account wrote last. */
    private final Map<Long, Deque<Long>> written = new HashMap<>();

    Chat(JdbcClient database) {
        this.database = database;
    }

    /** Returns what to send as a message of this type, or null if there is nothing to say. */
    Answer say(String type, long account, String given) {
        String text = clean(given);
        if (text.isEmpty()) {
            return null;
        }
        if (isTooFast(account)) {
            return new Unsaid("unsaid", "fast", 0);
        }
        Writer writer = database.sql("""
            select name, greatest(0, ceil(extract(epoch from muted_until - now()) / 60)) as minutes
            from account where id = ?
            """).param(account)
            .query((row, number) -> new Writer(row.getString("name"), row.getLong("minutes")))
            .optional().orElse(null);
        if (writer == null) {
            return null;
        }
        return writer.mutedMinutes() > 0 ? new Unsaid("unsaid", "muted", writer.mutedMinutes())
            : new Said(type, account, writer.name(), text);
    }

    private synchronized boolean isTooFast(long account) {
        long now = System.nanoTime();
        Deque<Long> times = written.computeIfAbsent(account, id -> new ArrayDeque<>());
        while (!times.isEmpty() && now - times.peek() > WHILE_NANOS) {
            times.poll();
        }
        if (times.size() >= MOST) {
            return true;
        }
        times.add(now);
        return false;
    }

    /**
     * One line of visible text. Invisible characters can turn the direction of a line round
     * or look like an empty message; only the one that joins emojis stays. Of many accents
     * on one letter, which would reach into other lines, two stay.
     */
    static String clean(String given) {
        String text = Normalizer.normalize(given, Normalizer.Form.NFC)
            .replaceAll("[\\p{Cf}\\p{Cs}\\p{Co}\\p{Cn}&&[^\\u200d]]|[\\u115f\\u1160\\u2800\\u3164\\uffa0]", "")
            .replaceAll("[\\s\\p{Cc}\\p{Z}]+", " ")
            .replaceAll("(\\p{M}{2})\\p{M}+", "$1")
            .strip();
        return text.replaceAll("[\\u200d\\p{M}\\s]", "").isEmpty() ? "" : text;
    }
}
