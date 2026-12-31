# Seamless walls

Issue: #299

## Why

Walls were drawn from equal pieces of one and a half metres, each with its own dark outline and its own bricks. A wall that ran at an angle looked like a row of single blocks, and corners had a gap.

## What Changes

- Garden walls, the walls of bridges and noise barriers are drawn as one body. The pieces that stand on the map are cut out of it, so that the player can still walk before and behind it.
- Bricks and covers go on along the whole wall. Only the wall as a whole has an outline, and it casts a shade.
- Corners that the map data cut off by up to 1.6 metres are closed, for the eye and for the feet. Wider gaps stay open.
- There are four kinds of garden walls: red brick, dark clinker, sandstone, and plaster with a tiled top. Walls that touch are of one kind.
- Noise barriers are panels between posts.

Which kind stands where is invented. The map data do not change.

## Capabilities

### Modified Capabilities

- `village-map`: the look of walls

## Impact

`frontend/src/map/`: `walls.ts` is new, `map.ts` uses it, and the old walls leave `houses.ts`.
