# Design

An arm is no obstacle of the map: it would hold a vehicle on the track, where the train comes. So the ground of a vehicle has `bars`, which is asked with the places before and after a move. `Gates.stops` says yes only if the vehicle, with its trailer, was wholly outside and clear of the arm before and is under the arm after it. Once any part is past the arm, or an arm comes down on it, the gate lets it go.

An arm counts from halfway down.

## Not done

- Half gates stay half gates: as in reality, there is room beside them on the other lane.
- Those on foot can still get past. Villagers, buses and the post wait for trains by the timetable as before.
