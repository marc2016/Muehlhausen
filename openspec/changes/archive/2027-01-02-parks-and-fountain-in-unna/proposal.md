# Proposal

Issue: #633, #634, #635
Version: minor

## Why

The owner walked through the new town of Unna and found two small parks plain, one of them with benches that lie about at random, and the fountain in front of the town hall small and still.

## What Changes

- The park at the Morgenstraße gets a place of slabs around a flower bed, as the aerial image shows it, with a wall and benches on both sides that face the bed.
- The Stadtgarten gets winding paths of gravel, a round place with a flower bed in its middle, more trees and shrubs in groups, flower beds, benches along the paths and lamps. The owner allowed it to differ from the map data.
- The fountain at the Rathausplatz is drawn anew: an octagonal basin of sandstone with two bowls, water that falls and jets that move. In winter it is frozen. Benches and flower pots stand around it.
- Benches can also face the east.

### Assumptions (not confirmed by the owner)

- The looks of the fountain are invented, as there are no pictures of the real one from the ground.
- The round place in the Stadtgarten, its beds and the lamps are invented. The other two fountains of this kind in the old town stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the parks of Unna and the fountain at the town hall.
- `benches`: benches that face the east.

## Impact

- **Map**: `tools/map/parks.py` and `tools/map/source/town/parks.json`. No house changes its place or number.
- **Frontend**: `frontend/src/map/fountain.ts`, beds from the map in `garden.ts`, turned benches.
- **Backend**: none.
