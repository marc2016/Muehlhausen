package app.muehlhausen;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Component;

/** Remembers how full harvesters and farm trailers are, whoever drives them. The games know which vehicles that are. */
@Component
class Loads {

    /** No game has more vehicles. */
    private static final int MOST = 2000;
    private static final int KINDS = 20;
    /** Less than this is as good as empty. */
    private static final double EMPTY = 0.005;

    /** What a client sends when its player puts something in or takes it out; 1 is a full load. */
    record Haul(String type, Integer vehicle, Integer what, Double by) {

        boolean valid() {
            return vehicle != null && vehicle >= 0 && vehicle < MOST && what != null && what >= 0 && what < KINDS
                && by != null && Math.abs(by) <= 1;
        }
    }

    record Load(int vehicle, int what, double amount) {
    }

    record News(String type, List<Load> loads) {
    }

    private final Map<Integer, Load> loads = new TreeMap<>();

    synchronized News all() {
        return new News("loads", List.copyOf(loads.values()));
    }

    /** Returns how full the vehicle is now. With something else in it, nothing goes in. */
    synchronized News haul(Haul haul) {
        Load old = loads.get(haul.vehicle());
        if (old != null && old.what() != haul.what()) {
            return new News("loads", List.of(old));
        }
        double amount = Math.clamp((old == null ? 0 : old.amount()) + haul.by(), 0, 1);
        Load load = new Load(haul.vehicle(), haul.what(), amount < EMPTY ? 0 : amount);
        if (load.amount() == 0) {
            loads.remove(load.vehicle());
        } else {
            loads.put(load.vehicle(), load);
        }
        return new News("loads", List.of(load));
    }
}
