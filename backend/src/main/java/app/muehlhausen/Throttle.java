package app.muehlhausen;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;

/** Allows something only so many times within a while, counted for each key. */
class Throttle {

    private record Count(int times, long since) {
    }

    private final int limit;
    private final long nanos;
    private final Map<Object, Count> counts = new ConcurrentHashMap<>();

    Throttle(int limit, Duration within) {
        this.limit = limit;
        this.nanos = within.toNanos();
    }

    /** Refuses when the limit is reached. */
    void check(Object key) {
        Count count = counts.get(key);
        if (count != null && !isOver(count) && count.times >= limit) {
            throw new Refusal(HttpStatus.TOO_MANY_REQUESTS, "too-often");
        }
    }

    /** Returns whether the limit is reached now. */
    boolean count(Object key) {
        counts.values().removeIf(this::isOver);
        return counts.compute(key, (k, count) -> count == null
            ? new Count(1, System.nanoTime()) : new Count(count.times + 1, count.since)).times >= limit;
    }

    /** Counts, and returns whether it was still within the limit. */
    boolean allows(Object key) {
        counts.values().removeIf(this::isOver);
        return counts.compute(key, (k, count) -> count == null
            ? new Count(1, System.nanoTime()) : new Count(count.times + 1, count.since)).times <= limit;
    }

    void forget(Object key) {
        counts.remove(key);
    }

    private boolean isOver(Count count) {
        return System.nanoTime() - count.since > nanos;
    }
}
