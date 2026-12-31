# Richer gardens

Issue: #177

## Why

The gardens at the houses look bare: a lawn with a few daisies, and in many of them nothing at all.

## What Changes

- The map no longer says that a whole rectangle around each path lies beside that path. Because of this mistake no plants and few things were put in many gardens.
- Gardens get beds of earth: along fences, hedges and low walls, at the walls of the houses and in the lawn.
- In the beds grow garden plants that follow the season, such as tulips, lavender, sunflowers, dahlias and ornamental grass, and shrubs such as rhododendron, forsythia, lilac, roses and box.
- Below windows only low plants grow. Doors, paths, terraces and what stands in the garden stay free.

Which garden has which beds and plants is invented. Plants do not block the way.

## Capabilities

### Modified Capabilities

- `vegetation`: gardens have beds

## Impact

`frontend/src/map/`: `garden.ts` is new; `flora.ts`, `plants.ts` and `map.ts` use it. `tools/map/build_map.py` changes, and with it `edges.png`, `walks.png` and the things in `world.json`.
