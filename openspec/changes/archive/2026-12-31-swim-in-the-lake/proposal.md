# Proposal

Issue: #323

## Why

The owner wants to swim in the lake. Until now its water stopped everybody on foot like a wall.

## What Changes

- On foot one goes into the lake from any shore or from the jetty: first wading, then swimming, slower than walking. The key and button for sprinting also make swimming faster.
- Swimmers have pictures of their own, which other players see too, and it splashes.
- While swimming there is no jumping, no device in hand and no camp.
- A game saved in the water goes on there, and the navigation leads swimmers ashore.

### Assumptions (not yet confirmed by the owner)

- Only the lake is for swimming, not the ponds and streams.
- Nobody drowns or gets tired beyond the usual stamina of a sprint.
- In winter the lake stays frozen; one skates there instead.
- Swimmers wear a T-shirt and shorts in the colours of their clothes. There is no swimwear to choose.

## Capabilities

### New Capabilities

- `swimming`: how players swim in the lake.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/map/swim.ts`; `map.ts`, `fleet.ts`, `footway.ts`, `onfoot.ts`, `play.ts` and `MapScene.ts`. The server and the messages between players stay as they are.
