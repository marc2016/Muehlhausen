# Goals and springs

Issue: #16

## Why

Going through the village showed two things that make no sense: the football pitches have no goals, and some streams begin or end in the middle of a meadow because the map data stops there.

## What Changes

- Every football pitch gets a goal at both ends, turned with the pitch.
- A stream that begins away from any road starts at a spring: a small pool with stones. Mühlhausen is known for its many springs.
- A stream that begins or ends beside a road comes out of or runs into a pipe in a wall.

## Capabilities

### Modified Capabilities

- `village-map`: sports grounds and the ends of streams

## Impact

`tools/map/build_map.py` and its tests, the files in `frontend/public/map/`, and the drawing code in `frontend/src/map/`.
