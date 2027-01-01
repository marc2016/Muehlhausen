# Beds on the island at the Bruchstraße

Issue: #521
Version: minor

## Why

The island at the Bruchstraße looks bare: asphalt with a strip of grass, a tree and a mine cart. Marc wants it to look more natural.

## What Changes

- The mine cart moves to the wide southern end of the island, with a bed around it.
- The tree gets a bed of its own, whose plants change with the seasons like those in the gardens.
- A passage of red clinker in a herringbone pattern leads across the island between the two beds.

## Capabilities

### Modified Capabilities

- `village-map`: the island has beds and a paved passage.

## Impact

`roadside.json`, `build_map.py` and `world.json` (new list `islands`), `islands.ts` (new), `map.ts`, `flora.ts`, `slabsview.ts`.
