# Proposal

Issue: #191, #192

## Why

Players want to get around faster at any time, not only where a bicycle or a car stands. And whoever rides a skateboard, inline skates, a bicycle or a go-kart should wear a helmet.

## What Changes

- A skateboard and inline skates are always in the bag. Taken in hand, the button of the device gets on anywhere outside; after getting off, they are back in the bag.
- Inline skates are new: a little slower than the skateboard, but nimbler.
- On skateboards, inline skates and bicycles the figure wears a helmet in the colour of the vehicle. In the go-kart it already wears one with a visor. The other players see it too.
- Skateboards and bicycles become faster, because a sprint on foot was faster than a skateboard.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `devices`: skateboard and inline skates in the bag.
- `vehicles`: inline skates, helmets and speeds.

## Impact

- **Code**: `frontend/src/vehicles/` (`pocket.ts`, `skates.ts`, `fleet.ts`, `rider.ts`), `frontend/src/gear/`, `MapScene.ts`
- **Server**: none; what comes out of a bag uses vehicle numbers that the server already lets through
