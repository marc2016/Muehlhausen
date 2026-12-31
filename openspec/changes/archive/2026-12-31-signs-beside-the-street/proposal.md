# Signs beside the street

Issue: #393

## Why

The place name sign and many other signs stand partly on the street. The map builder looked for a free place for the middle of a sign only, not for its width.

## What Changes

- Place name signs, street name signs, traffic signs, bus stops, traffic lights and the signs at closed ways stand beside the street with their whole width.
- Their boards do not hang over the street either, where there is room.
- Nothing else on the map moves.

## Capabilities

### Modified Capabilities

- `village-map`: where signs stand

## Impact

`tools/map/` and its tests, `frontend/public/map/world.json`.
