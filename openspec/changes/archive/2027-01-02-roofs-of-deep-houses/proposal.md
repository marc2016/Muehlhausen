# Proposal

Issue: #640
Version: patch

## Why

Houses that reach far back, most of them in Unna, got one slope of tiles as deep as the whole house. It looked like a huge, stretched roof. Marc marked two of them (x -1992.5, y 1799.9 and x -2515.5, y 1376.4) and asked to look at all such roofs.

## What Changes

- A deep house with its ridge along the street gets a slope behind the ridge.
- A large block gets slopes on all four sides of a flat middle with domes of glass, vents and the head of a staircase.
- A long house with its gable to the street gets a roof of usual length and a lower part behind it, with a flat roof or a second gable.
- Long flat roofs of halls and garages get glass, vents and joints.
- Houses of usual depth, walls, doors and the place of every building stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: how the roofs of deep buildings look.

## Impact

- **Code**: `frontend/src/map/` (`roofs.ts`, `houses.ts`, `map.ts`)
- **Map data and server**: none
