package app.muehlhausen;

import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Keeps what admins set about the time in the village. The games work out the time from it. */
@Component
class VillageTime {

    /**
     * The season, or null if it follows the date; what the clocks showed at the instant
     * `since`, or null for the real time in Germany; and how many minutes a day lasts.
     */
    record Clock(String season, Long start, Long since, int dayMinutes) {
    }

    /** What the games get. With `now` they do not depend on the clocks of their devices. */
    record News(String type, long now, Clock clock) {
    }

    private static final Set<String> SEASONS = Set.of("fruehling", "sommer", "herbst", "winter");
    private static final int REAL_DAY = 24 * 60;
    private static final int LONGEST_DAY = 7 * REAL_DAY;
    /** The years 2000 to 2100. */
    private static final long FIRST = 946_684_800_000L;
    private static final long LAST = 4_102_444_800_000L;

    private final JdbcClient database;
    private volatile Clock clock;

    VillageTime(JdbcClient database) {
        this.database = database;
        clock = database.sql("select season, clock_start, clock_since, day_minutes from setting")
            .query((row, number) -> new Clock(row.getString("season"), row.getObject("clock_start", Long.class),
                row.getObject("clock_since", Long.class), row.getInt("day_minutes")))
            .single();
    }

    News news() {
        return new News("time", System.currentTimeMillis(), clock);
    }

    static boolean valid(String season, Long start, int dayMinutes) {
        return (season == null || SEASONS.contains(season))
            && (start == null ? dayMinutes == REAL_DAY
                : start >= FIRST && start < LAST && dayMinutes > 0 && dayMinutes <= LONGEST_DAY);
    }

    /** From now on the clocks go on from `start`. */
    synchronized void set(String season, Long start, int dayMinutes) {
        Clock next = new Clock(season, start, start == null ? null : System.currentTimeMillis(), dayMinutes);
        database.sql("update setting set season = ?, clock_start = ?, clock_since = ?, day_minutes = ?")
            .param(next.season()).param(next.start()).param(next.since()).param(next.dayMinutes()).update();
        clock = next;
    }
}
