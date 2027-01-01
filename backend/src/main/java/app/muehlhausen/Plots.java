package app.muehlhausen;

import java.sql.Timestamp;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Keeps the soil of the fields in squares, so that crops grow while nobody plays. The games know how it looks. */
@Component
class Plots {

    /** The soil in which something grows; the others are bare. */
    static final int SOWN = 2;
    private static final int SOILS = 4;
    private static final int LINES = 32;
    /** The side of a square, in the units of the map. */
    static final int SIDE = 16;
    /** No map has more squares in a row. */
    private static final int LONGEST = 100_000 / SIDE;
    static final long RIPE = Duration.ofDays(3).toMillis();
    private static final long CROP_LIFE = Duration.ofDays(14).toMillis();
    private static final long BARE_LIFE = Duration.ofDays(3).toMillis();
    static final int MOST = 12_000;
    /** So many squares are told at once, which fits into the buffer of a connection. */
    private static final int PIECE = 1000;
    private static final int MOST_AT_ONCE = 100;
    /** The machines are wide, and some hang far behind the tractor. */
    private static final double REACH = 240;

    /** What a client sends when its player has worked some squares: for each one x, y, soil and line. */
    record Till(String type, List<Integer> plots) {

        boolean valid() {
            if (plots == null || plots.isEmpty() || plots.size() % 4 != 0 || plots.size() > MOST_AT_ONCE * 4) {
                return false;
            }
            for (int i = 0; i < plots.size(); i++) {
                int limit = switch (i % 4) {
                    case 2 -> SOILS;
                    case 3 -> LINES;
                    default -> LONGEST;
                };
                Integer value = plots.get(i);
                if (value == null || value < 0 || value >= limit) {
                    return false;
                }
            }
            return true;
        }
    }

    private record Square(int x, int y) {
    }

    private record Plot(Square at, int soil, int line, long made) {

        boolean over(long now) {
            return now - made > (soil == SOWN ? CROP_LIFE : BARE_LIFE);
        }

        boolean grows(long now) {
            return soil == SOWN && now - made < RIPE;
        }
    }

    /** What the games get: for each square x, y, soil, line and its age in seconds, which does not depend on their clocks. */
    record News(String type, List<Long> plots) {
    }

    private final JdbcTemplate database;
    private final TransactionTemplate transaction;
    private final Map<Square, Plot> plots = new HashMap<>();

    Plots(JdbcTemplate database, TransactionTemplate transaction) {
        this.database = database;
        this.transaction = transaction;
        database.query("select x, y, soil, line, made_at from plot", row -> {
            Square at = new Square(row.getInt("x"), row.getInt("y"));
            plots.put(at, new Plot(at, row.getInt("soil"), row.getInt("line"), row.getTimestamp("made_at").getTime()));
        });
    }

    /** Everything there is, in pieces that fit into the buffer of a connection. */
    synchronized List<News> all() {
        long now = System.currentTimeMillis();
        List<Plot> here = plots.values().stream().filter(plot -> !plot.over(now)).toList();
        List<News> news = new ArrayList<>();
        for (int from = 0; from < here.size(); from += PIECE) {
            news.add(news(here.subList(from, Math.min(here.size(), from + PIECE)), now));
        }
        return news;
    }

    /** Changes squares near a place and returns what to tell everybody, or null if nothing has changed. */
    News till(double x, double y, Till till) {
        return till(x, y, till, System.currentTimeMillis());
    }

    synchronized News till(double x, double y, Till till, long now) {
        Map<Square, Plot> changed = new HashMap<>();
        List<Integer> values = till.plots();
        for (int i = 0; i < values.size(); i += 4) {
            Square at = new Square(values.get(i), values.get(i + 1));
            Plot old = plots.get(at);
            boolean growing = old != null && old.grows(now);
            if (!growing && Math.hypot((at.x() + 0.5) * SIDE - x, (at.y() + 0.5) * SIDE - y) < REACH) {
                changed.put(at, new Plot(at, values.get(i + 2), values.get(i + 3), now));
            }
        }
        if (changed.isEmpty()) {
            return null;
        }
        List<Plot> list = List.copyOf(changed.values());
        transaction.executeWithoutResult(status -> database.batchUpdate("""
            insert into plot (x, y, soil, line, made_at) values (?, ?, ?, ?, ?)
            on conflict (x, y) do update set soil = excluded.soil, line = excluded.line, made_at = excluded.made_at
            """, list, list.size(), (row, plot) -> {
                row.setInt(1, plot.at().x());
                row.setInt(2, plot.at().y());
                row.setInt(3, plot.soil());
                row.setInt(4, plot.line());
                row.setTimestamp(5, new Timestamp(plot.made()));
            }));
        plots.putAll(changed);
        return news(list, now);
    }

    /** The games know themselves when a square is over; this makes room. Above the limit bare ground goes first. */
    @Scheduled(fixedRate = 600_000, initialDelay = 600_000)
    synchronized void tidy() {
        long now = System.currentTimeMillis();
        List<Plot> gone = new ArrayList<>(plots.values().stream().filter(plot -> plot.over(now)).toList());
        plots.values().removeAll(gone);
        List<Plot> tooMany = plots.values().stream()
            .sorted(Comparator.comparing((Plot plot) -> plot.soil() == SOWN).thenComparingLong(Plot::made))
            .limit(Math.max(0, plots.size() - MOST)).toList();
        plots.values().removeAll(tooMany);
        gone.addAll(tooMany);
        if (!gone.isEmpty()) {
            transaction.executeWithoutResult(status -> database.batchUpdate("delete from plot where x = ? and y = ?",
                gone, 1000, (row, plot) -> {
                    row.setInt(1, plot.at().x());
                    row.setInt(2, plot.at().y());
                }));
        }
    }

    private static News news(List<Plot> some, long now) {
        List<Long> values = new ArrayList<>(some.size() * 5);
        for (Plot plot : some) {
            values.addAll(List.of((long) plot.at().x(), (long) plot.at().y(), (long) plot.soil(), (long) plot.line(),
                Math.max(0, now - plot.made()) / 1000));
        }
        return new News("plots", values);
    }
}
