# Design

## Borrowed vehicles have places of their own

What drives by timetable is no part of the fleet, as its place follows from the clock. Each of them has a twin in `Fleet.regulars` that is off the map until somebody borrows it. The timetable leaves out a vehicle exactly while its twin is on the map. Other players need no new message: they hear that somebody drives the twin, and their timetable leaves out the same vehicle.

After five minutes without a driver the twin goes, once neither it nor its place on the round is in view.

## Cleared places

The snow that the service clears follows from the round. What players clear is kept apart, as the time of clearing for each square unit, and is forgotten after the snow has settled again. While a vehicle of the service is borrowed, the lanes that it would have cleared count as not cleared.

## Jams

A car that cannot go on names what stands on its lane. After 12 seconds the nearest passer-by, or else somebody from out of view, walks there and drives it away as a normal trip. Out of view it is simply gone after 25 seconds. Parked cars of the village return to their place unseen. Trailers and helicopters are only cleared away out of view, as nobody can drive them off.
