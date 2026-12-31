# Proposal

Issue: #328

## Why

The owner wants the railway to have a loop that leads once around the village, and a second station on it in the north. Later the line may go on through Unna and Lünern.

## What Changes

- A single track leaves the main line in the west of the village, leads clockwise around it and comes back to the main line in the east.
- One regional train is always on its way round the loop. A round takes one period of the timetable, 240 seconds, with a stop at both stations.
- A second station, "Mühlhausen Nord", beside the Heerener Straße: a brick building with a red roof, one platform, a square and a car park.
- Gates where the loop crosses asphalt streets, and small steel bridges over the two streams.

### Assumptions (not yet confirmed by the owner)

- The loop and the station are invented. The loop stays between the village and Uelzen, so that no house has to go; some trees and bushes do.
- The train runs clockwise, so that it joins the northern track without crossing the southern one.
- Paths and tracks without asphalt have no gates; the train whistles there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trains`: the train on the loop.
- `village-map`: the loop and the second station.

## Impact

- **Map tools**: `tools/map/loop.py` with `source/loop.json`, and `source/station_north.json`.
- **Code**: `trains.ts`, `gates.ts`, `station.ts` and `map.ts`. The server stays as it is.
