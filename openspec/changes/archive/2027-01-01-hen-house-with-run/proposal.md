# Proposal

Issue: #550
Version: minor

## Why

The owner marked two places at the dairy farm on the village map. The small building beside the beer garden is in reality the hen house, with a run around it; the aerial image shows the strip of scratched ground west and north of it. In the game it is a small house where somebody lives, and a little hen house stands in the garden instead.

## What Changes

- The building becomes a hen house: red boards, a slate roof, a hatch with a ladder for the hens, a nest with eggs and a door.
- Around it lies a run of bare ground behind a wire fence, with a tree, a perch, a feeder, water and sand to bathe in. An open gate lets the player in.
- Eight hens and a rooster live there by day and do not leave the run.
- Eggs are taken at the house, grain is strewn at the house or in the run, with the same numbers as before.
- The little hen house in the garden goes away. The one in Uelzen stays.

### Assumptions (not confirmed by the owner)

- Front, gate and what stands in the run are invented, as there is no photo. One cannot enter the house.
- The gate is always open, and the hens stay inside anyway.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `farm-animals`: the hen house of the dairy farm has a run.

## Impact

- **Map**: `tools/map/henhouse.py` and `source/hens.json`, applied last, so that nothing else moves but one street lamp and two things in the garden.
- **Frontend**: `map/farm.ts`, `map/wildlife.ts`, `farm/yard.ts`, small hooks in `map/map.ts`.
- **Backend**: none. Saved games keep their eggs and the hens that were fed.
