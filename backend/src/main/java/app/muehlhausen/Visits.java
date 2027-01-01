package app.muehlhausen;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Writes into the log who is in the village and for how long, one entry for each visit, and counts it all. */
@Component
class Visits {

    private record Visit(long entry, LocalDate day, long since, long seen) {

        long minutes() {
            return Duration.ofNanos(seen - since).toMinutes();
        }
    }

    /** Whoever is back so soon only lost the connection, or loaded the page anew. */
    private static final long PAUSE_NANOS = Duration.ofMinutes(5).toNanos();
    static final ZoneId ZONE = ZoneId.of("Europe/Berlin");

    private final Village village;
    private final AdminLog log;
    private final Statistics statistics;
    /** By account. Only the scheduler uses it. */
    private final Map<Long, Visit> visits = new HashMap<>();
    private LocalDate today;

    Visits(Village village, AdminLog log, Statistics statistics) {
        this.village = village;
        this.log = log;
        this.statistics = statistics;
    }

    @Scheduled(fixedRate = 20, timeUnit = TimeUnit.SECONDS)
    void look() {
        look(village.present(), village.driving(), System.nanoTime(), LocalDateTime.now(ZONE));
    }

    /**
     * The minutes are written while the visit lasts, so that a restart of the server loses none.
     * `driving` says what the accounts drive that drive anything.
     */
    synchronized void look(Set<Long> present, Map<Long, String> driving, long now, LocalDateTime time) {
        visits.values().removeIf(visit -> now - visit.seen() > PAUSE_NANOS);
        LocalDate day = time.toLocalDate();
        boolean isNew = !day.equals(today);
        long played = 0;
        Map<String, Long> driven = new HashMap<>();
        for (long account : present) {
            Visit before = visits.get(account);
            if (before == null) {
                Optional<Long> entry = log.visit(account);
                if (entry.isPresent()) {
                    visits.put(account, new Visit(entry.get(), day, now, now));
                    statistics.lasts(day, null, 0);
                    isNew = true;
                }
                continue;
            }
            Visit visit = new Visit(before.entry(), before.day(), before.since(), now);
            visits.put(account, visit);
            // Whole seconds of the visit, so that no parts of them get lost.
            long seconds = Duration.ofNanos(now - visit.since()).toSeconds()
                - Duration.ofNanos(before.seen() - visit.since()).toSeconds();
            played += seconds;
            if (driving.containsKey(account)) {
                driven.merge(driving.get(account), seconds, Long::sum);
            }
            if (visit.minutes() != before.minutes()) {
                log.lasted(visit.entry(), visit.minutes());
                int length = Statistics.length(visit.minutes()), old = Statistics.length(before.minutes());
                if (length != old) {
                    statistics.lasts(visit.day(), old, length);
                }
            }
        }
        if (present.isEmpty()) {
            return;
        }
        statistics.present(day, present.size());
        if (isNew) {
            statistics.players(day);
            today = day;
        }
        if (played > 0) {
            statistics.played(time, played);
        }
        driven.forEach((kind, seconds) -> statistics.drove(day, kind, seconds));
    }
}
