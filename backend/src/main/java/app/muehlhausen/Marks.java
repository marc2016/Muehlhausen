package app.muehlhausen;

import java.sql.Timestamp;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Keeps what players have changed in the village, so that all see the same. The games know how it looks. */
@Component
class Marks {

    /** How long a mark of a kind stays, and how many of them each account can have. */
    private record Rule(Duration life, int most) {
    }

    private static final Map<String, Rule> RULES = Map.ofEntries(
        Map.entry("felled", new Rule(Duration.ofHours(24), 120)),
        Map.entry("trunk", new Rule(Duration.ofMinutes(10), 10)),
        Map.entry("sawdust", new Rule(Duration.ofMinutes(10), 10)),
        Map.entry("hole", new Rule(Duration.ofMinutes(10), 5)),
        Map.entry("cleared", new Rule(Duration.ofHours(2), 600)),
        Map.entry("grit", new Rule(Duration.ofHours(2), 400)),
        Map.entry("snowman", new Rule(Duration.ofHours(24), 3)),
        Map.entry("flower", new Rule(Duration.ofDays(7), 20)),
        Map.entry("tree", new Rule(Duration.ofDays(365), 20)),
        Map.entry("beer", new Rule(Duration.ofHours(24), 12)),
        Map.entry("taken", new Rule(Duration.ofSeconds(1), 10)),
        Map.entry("toy", new Rule(Duration.ofMinutes(15), 8)),
        Map.entry("lantern", new Rule(Duration.ofMinutes(4), 20)),
        Map.entry("heap", new Rule(Duration.ofHours(24), 20)),
        Map.entry("raked", new Rule(Duration.ofHours(24), 60)),
        Map.entry("cargo", new Rule(Duration.ofHours(24), 40)),
        Map.entry("lifted", new Rule(Duration.ofHours(24), 60)),
        Map.entry("tidied", new Rule(Duration.ofHours(6), 120)));
    /** They leave the place where they start, so many may start in one. */
    private static final Set<String> DRIFTING = Set.of("toy", "lantern");
    private static final int MOST = 3000;
    /** Two marks of a kind that are closer than this are the same. */
    private static final double SAME = 4;
    /** What is planted closes the hole up to this far away. */
    private static final double HOLE = 16;
    /** Cargo stands on other cargo, up to three high; its sort tells how many are below it. */
    private static final int PER_LEVEL = 80;
    private static final int LEVELS = 3;
    /** The wares are numbered in tens; there may be so many tens of them. */
    private static final int TENS = 2;

    private record Mark(long id, long account, String kind, int sort, double x, double y, long made) {

        boolean over(long now) {
            return now - made > RULES.get(kind).life().toMillis();
        }

        boolean near(double otherX, double otherY, double reach) {
            return Math.hypot(x - otherX, y - otherY) < reach;
        }
    }

    /** What the games get. The age in milliseconds does not depend on their clocks. */
    record Seen(long id, String kind, int sort, double x, double y, long age) {
    }

    record News(String type, List<Seen> marks, List<Long> gone) {
    }

    private static final int PIECE = 300;

    private final JdbcClient database;
    /** By id, so the oldest come first. */
    private final TreeMap<Long, Mark> marks = new TreeMap<>();

    Marks(JdbcClient database) {
        this.database = database;
        database.sql("select id, account_id, kind, sort, x, y, created_at from mark order by id")
            .query((row, number) -> new Mark(row.getLong("id"), row.getLong("account_id"), row.getString("kind"),
                row.getInt("sort"), row.getDouble("x"), row.getDouble("y"),
                row.getTimestamp("created_at").getTime()))
            .list().stream().filter(mark -> RULES.containsKey(mark.kind())).forEach(mark -> marks.put(mark.id(), mark));
    }

    static boolean valid(String kind, Integer sort) {
        return kind != null && RULES.containsKey(kind) && sort != null && sort >= 0
            && sort < switch (kind) {
                // That of a heap also tells how many pieces lie in it.
                case "heap" -> 2000;
                case "cargo" -> PER_LEVEL * LEVELS * TENS;
                case "lifted" -> LEVELS;
                default -> 100;
            };
    }

    /** Two marks of a kind in one place are the same unless one is above the other. */
    private static int level(String kind, int sort) {
        return switch (kind) {
            case "cargo" -> sort % (PER_LEVEL * LEVELS) / PER_LEVEL;
            case "lifted", "taken" -> sort;
            default -> 0;
        };
    }

    /** Everything there is, in pieces that fit into the buffer of a connection. */
    synchronized List<News> all() {
        long now = System.currentTimeMillis();
        List<Seen> seen = marks.values().stream().filter(mark -> !mark.over(now)).map(mark -> seen(mark, now)).toList();
        List<News> news = new ArrayList<>();
        for (int from = 0; from == 0 || from < seen.size(); from += PIECE) {
            news.add(new News("marks",
                seen.subList(from, Math.min(seen.size(), from + PIECE)), List.of()));
        }
        return news;
    }

    /** Makes a mark and returns what has changed, or null if nothing has. */
    synchronized News add(long account, String kind, int sort, double x, double y) {
        long now = System.currentTimeMillis();
        List<Mark> gone = new ArrayList<>(marks.values().stream().filter(mark -> mark.over(now)).toList());
        List<Mark> here = marks.values().stream().filter(mark -> !gone.contains(mark)).toList();
        String made = kind;
        if (kind.equals("felled")) {
            Mark planted = here.stream().filter(mark -> mark.kind().equals("tree") && mark.near(x, y, SAME))
                .findFirst().orElse(null);
            if (planted != null) {
                // It grows anew from the start.
                gone.add(planted);
                return replace(account, "tree", planted.sort(), planted.x(), planted.y(), now, gone);
            }
        }
        if (kind.equals("tidied")) {
            // A bin gets full again, so the newest time counts.
            here.stream().filter(mark -> mark.kind().equals(made) && mark.near(x, y, SAME)).forEach(gone::add);
        } else if (!DRIFTING.contains(kind) && here.stream().anyMatch(mark -> mark.kind().equals(made) && mark.near(x, y, SAME)
            && level(kind, mark.sort()) == level(kind, sort))) {
            return null;
        }
        if (kind.equals("flower") || kind.equals("tree")) {
            here.stream().filter(mark -> mark.kind().equals("hole") && mark.near(x, y, HOLE)).forEach(gone::add);
        }
        if (kind.equals("sawdust")) {
            here.stream().filter(mark -> mark.kind().equals("trunk") && mark.near(x, y, SAME)).forEach(gone::add);
        }
        if (kind.equals("taken")) {
            here.stream().filter(mark -> mark.near(x, y, SAME) && (sort == 0
                ? List.of("beer", "heap").contains(mark.kind())
                // From 1 on it tells the level of the cargo that was taken.
                : mark.kind().equals("cargo") && level("cargo", mark.sort()) == sort - 1)).forEach(gone::add);
        }
        List<Mark> own = here.stream().filter(mark -> mark.account() == account && mark.kind().equals(made)).toList();
        gone.addAll(own.subList(0, Math.max(0, own.size() + 1 - RULES.get(kind).most())));
        long left = here.stream().filter(mark -> !gone.contains(mark)).count();
        here.stream().filter(mark -> !gone.contains(mark)).min(Comparator.comparingLong(Mark::id))
            .filter(oldest -> left >= MOST).ifPresent(gone::add);
        return replace(account, kind, sort, x, y, now, gone);
    }

    private News replace(long account, String kind, int sort, double x, double y, long now, List<Mark> gone) {
        long id = database.sql("""
                insert into mark (account_id, kind, sort, x, y, created_at) values (?, ?, ?, ?, ?, ?) returning id
                """)
            .param(account).param(kind).param(sort).param(x).param(y).param(new Timestamp(now))
            .query(Long.class).single();
        Mark mark = new Mark(id, account, kind, sort, x, y, now);
        marks.put(id, mark);
        List<Long> ids = gone.stream().map(Mark::id).distinct().toList();
        forget(ids);
        return new News("marks", List.of(seen(mark, now)), ids);
    }

    /** The games know themselves when a mark is over; this only makes room. */
    @Scheduled(fixedRate = 600_000, initialDelay = 600_000)
    synchronized void tidy() {
        long now = System.currentTimeMillis();
        forget(marks.values().stream().filter(mark -> mark.over(now)).map(Mark::id).toList());
    }

    /** The marks of an account that was deleted are gone from the database already. */
    private void forget(List<Long> ids) {
        if (!ids.isEmpty()) {
            database.sql("delete from mark where id in (:ids)").param("ids", ids).update();
            ids.forEach(marks::remove);
        }
    }

    private static Seen seen(Mark mark, long now) {
        return new Seen(mark.id(), mark.kind(), mark.sort(), mark.x(), mark.y(), now - mark.made());
    }
}
