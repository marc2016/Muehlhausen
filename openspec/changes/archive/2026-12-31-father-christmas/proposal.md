# Proposal

Issue: #90

## Why

The owner wants to see Father Christmas in the air over the village now and then, but only in the Christmas season. Sometimes he should also bring presents to the houses.

## What Changes

- From 1 December to 6 January Father Christmas crosses the view every few minutes in his sleigh, drawn by four reindeer with Rudolf and his red nose alone in front.
- On many of these visits he delivers a present. On a roof that is large enough he lands, walks to the chimney and drops the present in. Over a smaller roof the sleigh hovers and he lets himself down on a rope. Where a building has no chimney he beams himself in.
- Bells, a deep "Ho ho ho!" and the beam can be heard.

### Assumptions (not yet confirmed by the owner)

- The Christmas season is the time in which the village wears its lights.
- Each player sees a Father Christmas of their own, as with the fireworks.
- Garages and halls get presents too, because hardly any home has no chimney.

## Capabilities

### New Capabilities

- `father-christmas`: when Father Christmas comes, how he flies and how he delivers presents.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/map/santa.ts` (what he does) and `sleigh.ts` (the pictures); `houses.ts` tells where roofs and chimneys are; new sounds in `effects.ts`; `MapScene.ts` shows him. The server stays as it is.
