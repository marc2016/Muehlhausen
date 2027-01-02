# Proposal

Issue: #572
Version: patch

## Why

Fences, hedges and walls shut one square metre for each piece of 1.5 metres, so every third metre along them is free. Where they run up and down or at a slant, one can walk through.

## What Changes

- Fences, hedges and walls stop the player along their whole line.
- 83 gardens, yards and meadows that only these holes led to get a real opening in their fence, which can be seen.
- The grill of the Christmas feast stands 30 centimetres further south, clear of the fence behind it.

## Capabilities

### Modified Capabilities

- `village-map`: fences have no holes, and no garden is closed on all sides.

## Impact

- **Code**: `frontend/src/map/map.ts`, `frontend/src/feasts/sites.ts`
- **Map files**: `tools/map/openings.py`, `tools/map/source/openings.json`, `frontend/public/map/world.json`
- **Server**: none
