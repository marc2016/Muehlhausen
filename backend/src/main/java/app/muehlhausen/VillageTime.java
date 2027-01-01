package app.muehlhausen;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Keeps what admins set about the time and the weather in the village. The games work out both from it. */
@Component
class VillageTime {

    /**
     * The season, or null if it follows the date; what the clocks showed at the instant
     * `since`, or null for the real time in Germany; how many minutes a day lasts;
     * and whether snow lies in winter, or null if it comes and goes by itself.
     */
    record Clock(String season, Long start, Long since, int dayMinutes, String snow) {
    }

    /** The weather that an admin chose, and from when until when; null: until it is changed. */
    record Weather(String kind, long since, Long until) {
    }

    /**
     * What the games get. With `now` they do not depend on the clocks of their devices.
     * Without a weather it changes by itself.
     */
    record News(String type, long now, Clock clock, Weather weather) {
    }

    private static final Set<String> SEASONS = Set.of("fruehling", "sommer", "herbst", "winter");
    private static final Set<String> WEATHERS =
        Set.of("sonne", "wolken", "niesel", "regen", "gewitter", "schnee");
    private static final Set<String> SNOW = Set.of("liegt", "taut", "keiner");
    private static final int REAL_DAY = 24 * 60;
    private static final int LONGEST_DAY = 7 * REAL_DAY;
    /** The years 2000 to 2100. */
    private static final long FIRST = 946_684_800_000L;
    private static final long LAST = 4_102_444_800_000L;

    private final JdbcClient database;
    private volatile Clock clock;
    private volatile Weather weather;

    VillageTime(JdbcClient database) {
        this.database = database;
        clock = database.sql("select season, clock_start, clock_since, day_minutes, snow from setting")
            .query((row, number) -> new Clock(row.getString("season"), row.getObject("clock_start", Long.class),
                row.getObject("clock_since", Long.class), row.getInt("day_minutes"),
                row.getString("snow")))
            .single();
        weather = database.sql("select weather, weather_since, weather_until from setting where weather is not null")
            .query((row, number) -> new Weather(row.getString("weather"),
                row.getLong("weather_since"), row.getObject("weather_until", Long.class)))
            .optional().orElse(null);
    }

    News news() {
        long now = System.currentTimeMillis();
        Weather chosen = weather;
        boolean over = chosen != null && chosen.until() != null && chosen.until() <= now;
        return new News("time", now, clock, over ? null : chosen);
    }

    /** The season in the village, by what an admin chose or by the date the clocks show, as `seasonOf` in the games. */
    String season() {
        Clock now = clock;
        if (now.season() != null) {
            return now.season();
        }
        long millis = System.currentTimeMillis();
        // `start` holds the local time as if it was UTC.
        return now.start() == null ? season(month(millis, ZoneId.of("Europe/Berlin")))
            : season(month(now.start() + (millis - now.since()) * REAL_DAY / now.dayMinutes(), ZoneOffset.UTC));
    }

    private static int month(long millis, ZoneId zone) {
        return Instant.ofEpochMilli(millis).atZone(zone).getMonthValue();
    }

    static String season(int month) {
        return switch (month) {
            case 3, 4, 5 -> "fruehling";
            case 6, 7, 8 -> "sommer";
            case 9, 10, 11 -> "herbst";
            default -> "winter";
        };
    }

    static boolean valid(String season, Long start, int dayMinutes, String snow) {
        return (season == null || SEASONS.contains(season))
            && (snow == null || SNOW.contains(snow))
            && (start == null ? dayMinutes == REAL_DAY
                : start >= FIRST && start < LAST && dayMinutes > 0 && dayMinutes <= LONGEST_DAY);
    }

    /** From now on the clocks go on from `start`. */
    synchronized void set(String season, Long start, int dayMinutes, String snow) {
        Clock next = new Clock(season, start, start == null ? null : System.currentTimeMillis(), dayMinutes,
            snow);
        database.sql("update setting set season = ?, clock_start = ?, clock_since = ?, day_minutes = ?, snow = ?")
            .param(next.season()).param(next.start()).param(next.since()).param(next.dayMinutes())
            .param(next.snow()).update();
        clock = next;
    }

    /** A weather that nobody knows, or one for no time or for more than a day, makes no sense. */
    static boolean validWeather(String kind, Integer minutes) {
        return kind == null ? minutes == null
            : WEATHERS.contains(kind) && (minutes == null || minutes > 0 && minutes <= REAL_DAY);
    }

    /** Without a kind the weather changes by itself again. */
    synchronized void setWeather(String kind, Integer minutes) {
        long now = System.currentTimeMillis();
        Weather next = kind == null ? null
            : new Weather(kind, now, minutes == null ? null : now + minutes * 60_000L);
        database.sql("update setting set weather = ?, weather_since = ?, weather_until = ?")
            .param(kind).param(next == null ? null : next.since()).param(next == null ? null : next.until()).update();
        weather = next;
    }
}
