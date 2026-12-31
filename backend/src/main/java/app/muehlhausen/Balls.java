package app.muehlhausen;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Component;

/** Remembers the last kick of each football. The games know where a ball rolls from there. */
@Component
class Balls {

    /** A ball that nobody touches goes back after this time. */
    private static final long LIFE = Duration.ofMinutes(15).toMillis();
    /** The balls of the pitches have the numbers from -1 down to this. */
    private static final int PITCHES = -20;
    /** So far from the ball its player may be, in the units of the map. */
    private static final double REACH = 600;
    /** Units per second. */
    private static final double FASTEST = 500;

    /** What a client sends when its player kicks a ball, or picks up their own. */
    record Kick(String type, Long ball, Double x, Double y, Double u, Double v, Boolean gone) {

        boolean valid() {
            return ball != null && Village.Move.inRange(x) && Village.Move.inRange(y) && isSpeed(u) && isSpeed(v);
        }

        boolean near(double otherX, double otherY) {
            return Math.hypot(x - otherX, y - otherY) < REACH;
        }

        private static boolean isSpeed(Double value) {
            return value != null && Math.abs(value) <= FASTEST;
        }
    }

    private record Ball(Kick kick, int by, long made) {
    }

    /** What the games get. The age in milliseconds does not depend on their clocks. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Seen(long ball, double x, double y, double u, double v, long age, int by, Boolean gone) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record News(String type, List<Seen> balls, Boolean all) {
    }

    private final Map<Long, Ball> balls = new TreeMap<>();

    /** All balls that are not where they belong. */
    synchronized News all() {
        long now = System.currentTimeMillis();
        forget(now);
        return new News("balls", balls.values().stream().map(ball -> seen(ball, now)).toList(), true);
    }

    /** Takes a kick and returns what to tell everybody, or null if this account cannot do that. */
    synchronized News kick(long account, int player, Kick kick) {
        long now = System.currentTimeMillis();
        forget(now);
        long id = kick.ball();
        boolean own = id == account;
        boolean ofPitch = id < 0 && id >= PITCHES;
        boolean gone = Boolean.TRUE.equals(kick.gone());
        // The ball of somebody else has to be there, and only they pick it up.
        if (gone ? !own : !own && !ofPitch && !balls.containsKey(id)) {
            return null;
        }
        Ball ball = new Ball(kick, player, now);
        if (gone) {
            balls.remove(id);
        } else {
            balls.put(id, ball);
        }
        return new News("balls", List.of(seen(ball, now)), null);
    }

    private void forget(long now) {
        balls.values().removeIf(ball -> now - ball.made() > LIFE);
    }

    private static Seen seen(Ball ball, long now) {
        Kick kick = ball.kick();
        return new Seen(kick.ball(), kick.x(), kick.y(), kick.u(), kick.v(), now - ball.made(), ball.by(),
            Boolean.TRUE.equals(kick.gone()) ? true : null);
    }
}
