# Proposal

Issue: #405

## Why

The owner wants small advertising posters on the street lamps now and then, as they hang in real villages.

## What Changes

- About one street lamp in five carries a small poster, always the same ones.
- The posters advertise what there is in the game: the village shop, the brewery, the dairy farm, the mill, the train, football, and depending on the season boats, flowers, bathing, pumpkins, sledging and cocoa.

### Assumptions (not yet confirmed by the owner)

- "Now and then" means single lamps, not that posters come and go within a day. The selection changes with the season.
- The posters can only be looked at; nothing happens when a player stands in front of one.
- No real brands.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: some street lamps carry posters.

## Impact

- **Code**: new `posters.ts` in `frontend/src/map/`; `map.ts` and `festive.ts`. Map data and server stay as they are.
