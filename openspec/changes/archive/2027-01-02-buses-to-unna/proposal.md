# Buses to Unna

Issue: #620, #636
Version: minor

## Why

The town of Unna is on the map, but no bus goes there. Nobody can drive round its two big roundabouts either, as they have no name in the data, and where the bus station is in reality there is a meadow with a house.

## What changes

- Line 4 joins the village with Unna: station of Mühlhausen, Werler Straße, bus station, hospital, Lindenbrauerei and market.
- Line 5 joins Uelzen with the station of Unna, the Kreishaus, the Kurpark and the Königsborner Tor.
- On the ring around the old town buses drive anticlockwise only.
- The bus station gets its long platform with the curved roof, benches, a clock and a yard where buses have a break.
- Both roundabouts belong to the net of streets, and they and their approaches are one-way streets.
- The stop at the station of Unna is called "Bahnhof Unna", and there are stops near the market, the police station and the Kreishaus.
- People wait at every stop where there is room, also where its sign stands on the grass.

## Impact

`frontend/src/vehicles/` (`line.ts`, `buses.ts`, `parked.ts`), `frontend/src/map/busstation.ts`, `frontend/src/timetable/panel.ts`, `tools/map/` and the map.
