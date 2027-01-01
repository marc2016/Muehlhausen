package app.muehlhausen;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Counts how the village is used. Only sums are kept, and nothing that says who played. */
@Component
class Statistics {

    record Day(LocalDate day, int players, long seconds, int accounts) {
    }

    record Ride(String kind, long seconds) {
    }

    /**
     * `since` is the first day on which anything was counted, or null. `week` holds the seconds
     * played by weekday, from Monday, and hour. `lengths` holds the visits, from the shortest.
     */
    record Report(LocalDate since, int players, int peak, List<Day> days, long[][] week, int[] lengths,
        List<Ride> rides) {
    }

    /** The games name what is driven. Whatever else they say counts as the last of these. */
    private static final Set<String> KINDS = Set.of("car", "motorhome", "tractor", "harvester", "fire", "police",
        "rescue", "helicopter", "lorry", "forklift", "bus", "post", "service", "boat", "kart", "bicycle", "board",
        "carriage", "sled", "sleigh", "barrow", "other");
    private static final int[] LENGTHS = { 5, 15, 30, 60, 120 };
    /** Enough for twelve months. */
    private static final int DAYS = 400;

    private final JdbcClient database;

    Statistics(JdbcClient database) {
        this.database = database;
    }

    static int length(long minutes) {
        int length = 0;
        while (length < LENGTHS.length && minutes >= LENGTHS[length]) {
            length++;
        }
        return length;
    }

    /** So many are there at once. */
    void present(LocalDate day, int count) {
        database.sql("""
            insert into stat_day (day, players, peak) values (:day, :count, :count)
            on conflict (day) do update set players = greatest(stat_day.players, excluded.players),
                peak = greatest(stat_day.peak, excluded.peak)
            """).param("day", day).param("count", count).update();
    }

    /** Counts who was there on this day. Deleted accounts are no longer in the log, so the number never goes down. */
    void players(LocalDate day) {
        database.sql("""
            update stat_day set players = greatest(players, (select count(distinct actor_id) from admin_log
                where area = 'village' and action = 'visit'
                    and at < (:day::date + 1)::timestamp at time zone 'Europe/Berlin'
                    and at + (coalesce(detail, '0')::int + 1) * interval '1 minute'
                        > :day::date::timestamp at time zone 'Europe/Berlin'))
            where day = :day
            """).param("day", day).update();
    }

    void played(LocalDateTime time, long seconds) {
        database.sql("""
            insert into stat_hour (day, hour, seconds) values (?, ?, ?)
            on conflict (day, hour) do update set seconds = stat_hour.seconds + excluded.seconds
            """).param(time.toLocalDate()).param(time.getHour()).param(seconds).update();
    }

    void drove(LocalDate day, String kind, long seconds) {
        database.sql("""
            insert into stat_ride (day, kind, seconds) values (?, ?, ?)
            on conflict (day, kind) do update set seconds = stat_ride.seconds + excluded.seconds
            """).param(day).param(KINDS.contains(kind) ? kind : "other").param(seconds).update();
    }

    /** A visit that began on this day has become longer, or has just begun if it had no length before. */
    void lasts(LocalDate day, Integer before, int length) {
        if (before != null) {
            database.sql("update stat_length set visits = visits - 1 where day = ? and length = ?")
                .param(day).param(before).update();
        }
        database.sql("""
            insert into stat_length (day, length, visits) values (?, ?, 1)
            on conflict (day, length) do update set visits = stat_length.visits + 1
            """).param(day).param(length).update();
    }

    /** Everything from the first of these days until today. */
    Report report(String range, LocalDate today) {
        LocalDate from = switch (range) {
            case "week" -> today.minusDays(6);
            case "month" -> today.minusDays(29);
            case "year" -> today.withDayOfMonth(1).minusMonths(11);
            default -> throw new Refusal(HttpStatus.BAD_REQUEST, "range");
        };
        List<Day> days = database.sql("""
            select d::date, coalesce(s.players, 0),
                coalesce((select sum(seconds) from stat_hour h where h.day = d::date), 0),
                (select count(*) from account where created_at < (d::date + 1)::timestamp at time zone 'Europe/Berlin')
            from generate_series(?::date, ?::date, interval '1 day') d left join stat_day s on s.day = d::date order by 1
            """).param(from).param(today)
            .query((row, number) -> new Day(row.getObject(1, LocalDate.class), row.getInt(2), row.getLong(3), row.getInt(4)))
            .list();
        long[][] week = new long[7][24];
        database.sql("""
            select extract(isodow from day)::int, hour, sum(seconds) from stat_hour where day >= ? group by 1, 2
            """).param(from).query((row) -> {
                week[row.getInt(1) - 1][row.getInt(2)] = row.getLong(3);
            });
        int[] lengths = new int[LENGTHS.length + 1];
        database.sql("select length, sum(visits) from stat_length where day >= ? group by 1").param(from)
            .query((row) -> {
                lengths[row.getInt(1)] = row.getInt(2);
            });
        List<Ride> rides = database.sql("""
            select kind, sum(seconds) from stat_ride where day >= ? group by 1 order by 2 desc, 1
            """).param(from).query((row, number) -> new Ride(row.getString(1), row.getLong(2))).list();
        return new Report(database.sql("select min(day) from stat_day").query(LocalDate.class).optional().orElse(null),
            database.sql("select count(*) from account where seen_at >= ?::date::timestamp at time zone 'Europe/Berlin'")
                .param(from).query(Integer.class).single(),
            database.sql("select coalesce(max(peak), 0) from stat_day where day >= ?").param(from)
                .query(Integer.class).single(),
            days, week, lengths, rides);
    }

    @Scheduled(fixedRate = 1, timeUnit = TimeUnit.DAYS)
    void forgetOld() {
        for (String table : List.of("stat_day", "stat_hour", "stat_length", "stat_ride")) {
            database.sql("delete from " + table + " where day < current_date - ?").param(DAYS).update();
        }
    }
}
