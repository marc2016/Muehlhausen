# Proposal

Issue: #103

## Why

The owner wants to be able to jump. So far only the skateboard can; on foot the character only walks.

## What Changes

- On foot the character jumps with the space bar, or with B on the controller of touch screens, standing or walking.
- It also works inside houses.
- Other players see the jump.
- The landing is heard, on whatever the ground is.

### Assumptions (not yet confirmed by the owner)

- Jumping is there for its own sake: fences, hedges and water stop the character in the air as well.
- On a computer the space bar is enough; there is no extra button on the screen.

## Capabilities

### New Capabilities

- `jumping`: jumping on foot, outside and in houses.

### Modified Capabilities

None.

## Impact

- **Code**: `player.ts` (the jump), `art.ts` (the shadow), `MapScene.ts`, `HouseScene.ts`, `ears.ts`, and an optional field `jump` in the messages between the game and the server (`connection.ts`, `others.ts`, `Village.java`).
