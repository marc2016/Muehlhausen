# Proposal

Issue: #462
Version: minor

## Why

The map takes its buildings from OpenStreetMap, which lacks some that the aerial images show. The owner asked to go on with the missing halls.

## What Changes

- The three halls of the issue: behind the Bruchstraße, near the Mühlhauser Berg and, with solar panels, north of the Werler Straße.
- Five more large buildings that a second look at the aerial images found: three beside that hall north of the Werler Straße, a long stable near the street Im Erley and an old hall at the edge of the woods.

### Assumptions (not yet confirmed by the owner)

- Walls and gates are made up, because the images show only the roofs.
- Smaller sheds, garages and carports are still missing.
- Like all buildings the halls stand upright and not at their real angle.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: halls that OpenStreetMap lacks.

## Impact

- **Map**: new `tools/map/halls.py` and `source/halls.json`; eight more buildings in `world.json`.
