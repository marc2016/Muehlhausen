# Proposal

Issue: #637
Version: minor

## Why

The large building beside the station of Unna is the town's shopping centre, but the game shows a plain hall in a meadow (#637). The owner named three points: the centre itself, the way into the car park inside it, and the main entrance.

## What Changes

- The centre has several storeys: shops on the ground floor and the first floor, two decks of the car park above them, and cars on the roof.
- In the north-west, where the drive ends, two lanes lead into a round tower, in which a ramp winds up to the decks and the roof.
- The eastern end is round, of glass, and has the main entrance.
- In front of it lie a square with benches and a café, and a yard for deliveries.
- The centre is among the places on the map, and its windows are lit in the evening.

### Assumptions (not confirmed by the owner)

- The owner spoke of how it looks. One cannot walk or drive into it yet.
- Outline, ramp and cars on the roof follow the map data and the aerial image; the fronts and the shops are invented. The signs only say what is sold. The name "Neue Mühle" is the one of the building in OpenStreetMap.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the shopping centre of Unna.

## Impact

- **Map**: `tools/map/mall.py` with `tools/map/source/town/mall.json`. The three buildings of the map data keep their number, and the ramp is the last building of all.
- **Frontend**: `frontend/src/map/mall.ts`.
- **Backend**: none.
