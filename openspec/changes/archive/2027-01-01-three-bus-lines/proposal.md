# Three bus lines

Issue: #511
Version: minor

## Why

All buses drive the same round through the village. Uelzen has bus stops without a bus, and nobody gets to the lake by bus.

## What changes

- Line 1 stays the round through the village.
- Line 2 joins Uelzen with its station, the Osterfeldschule, the Denkmal and the Dorfstraße.
- Line 3 joins the station of Mühlhausen with the lake, the Werler Straße, Lünern and the Mühlhauser Berg.
- Each line has places of its own. People change at the Denkmal and at the station.
- Every line has two buses in each direction, so nobody waits longer than before.
- The app "Fahrplan" shows each line with its directions. The app "Rufen" and the choice of the stop in a bus say which line it is and where it goes.
- The way to the lake is a street called "Am See" with a loop on which buses turn. New stops stand where there was none.

## Impact

`frontend/src/vehicles/` (`line.ts`, `buses.ts`, `parked.ts`), `frontend/src/calls/`, `frontend/src/rides/choose.ts`, `tools/map/` and the map.
