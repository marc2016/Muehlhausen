# Proposal

Issue: #693
Version: minor

## Why

Shadows fall to the south-east all day long, and people, animals and fences have none. Marc asked for shadows that make sense everywhere, and for a simulated course of the sun.

## What Changes

- The sun has a direction as well as a height. Shadows fall away from it: to the west in the morning, to the north at noon, to the east in the evening. Low sun makes them long, so they are longer in winter than in summer.
- Houses, trees, hedges, walls, fences, lamps, signs, vehicles, people and animals throw them.
- They fade when the sun sets and under clouds. Then only a little shade stays right beside what stands there.

## Capabilities

### Modified Capabilities

- `day-and-night`: shadows follow the sun.

## Impact

- **Code**: `frontend/src/map/` (`cast.ts`, `shade.ts` and `bulk.ts` new, `sun.ts`, `map.ts`, `paint.ts`, `painter.ts`, `life.ts`), `frontend/src/vehicles/model.ts`, `MapScene.ts`, the map viewer
- **Server**: none
