# Proposal

Issue: #333

## Why

After #313 the game still did work in every frame that grew with the size of the village, not with what is near the player. Profiled in the test browser while standing in summer (8 seconds): giving way to trains 63 ms, closing the gates 25 ms, and waking the homes of animals about 63 ms, of 709 ms in all.

## What Changes

- Each train knows where its front is on the map. A vehicle or a gate that is further from it than the train is long, plus a margin, is done with after one distance. Before, every vehicle and every gate was measured against every piece of the track in every frame.
- The homes of animals are sorted into squares of the map. Only the homes near the view and those that are awake are looked at; before, all of them were, in every frame.
- The cars that are on their way near a car are collected without copying the list of all vehicles.

### What the issue suggested and what was found

- The issue suggested planning cars that are far out of view less often. Cars only exist near the view, and their planning is already spread over frames, so there was nothing to gain there.
- The path search of passers-by is cheap on average but takes up to 14 ms in a single frame. Spreading it over frames is a change of its own: #358.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trains`: what is far from every train is not checked against the track.

## Impact

- The homes of animals are looked at in the same order as before, so no requirement of `wildlife` changes.
- **Code**: `frontend/src/map/trains.ts`, `frontend/src/map/life.ts`, `frontend/src/vehicles/fleet.ts`, `frontend/src/vehicles/traffic.ts`. Nothing looks or behaves differently.
