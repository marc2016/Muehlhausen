# Pipes of the streams

Issue: #342

## Why

The wall with the pipe at the Mühlbach stood beside the water and always faced the viewer, whatever way the stream ran. The water ended in a round blob on the far side of the footpath. It looked as if somebody had put the wall down by mistake.

## What Changes

- The wall of a pipe stands across the end of its stream, with two wings along the banks. The water ends straight at the wall.
- The opening is part of the wall and faces the water. Where the stream allows it, the wall is turned towards the south, so that the opening can be seen.
- A stream ends before a footpath or a house that lies at its end. The path runs over the pipe.

## Capabilities

### Modified Capabilities

- `village-map`: the ends of the streams

## Impact

- `tools/map/build_map.py`: pipes are barriers of the kind `culvert` instead of things; the map is built again, and some reeds stand in other places.
- `frontend/src/map/`: `walls.ts` draws the wall and its opening, `map.ts` lets the water end at it, the old pictures leave `houses.ts`.
