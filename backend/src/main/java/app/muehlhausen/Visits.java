package app.muehlhausen;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Writes into the log who is in the village and for how long: one entry for each visit. */
@Component
class Visits {

    private record Visit(long entry, long since, long seen) {

        long minutes() {
            return Duration.ofNanos(seen - since).toMinutes();
        }
    }

    /** Whoever is back so soon only lost the connection, or loaded the page anew. */
    private static final long PAUSE_NANOS = Duration.ofMinutes(5).toNanos();

    private final Village village;
    private final AdminLog log;
    /** By account. Only the scheduler uses it. */
    private final Map<Long, Visit> visits = new HashMap<>();

    Visits(Village village, AdminLog log) {
        this.village = village;
        this.log = log;
    }

    @Scheduled(fixedRate = 20, timeUnit = TimeUnit.SECONDS)
    void look() {
        look(village.present(), System.nanoTime());
    }

    /** The minutes are written while the visit lasts, so that a restart of the server loses none. */
    synchronized void look(Set<Long> present, long now) {
        visits.values().removeIf(visit -> now - visit.seen() > PAUSE_NANOS);
        for (long account : present) {
            Visit before = visits.get(account);
            if (before == null) {
                log.visit(account).ifPresent(entry -> visits.put(account, new Visit(entry, now, now)));
                continue;
            }
            Visit visit = new Visit(before.entry(), before.since(), now);
            visits.put(account, visit);
            if (visit.minutes() != before.minutes()) {
                log.lasted(visit.entry(), visit.minutes());
            }
        }
    }
}
