# Proposal

Issue: #312

## Why

The owner wants a football that one can kick around in the village.

## What Changes

- A football lies in the middle of each football pitch of the village.
- The bag holds a football of the player's own, which can be put down anywhere outdoors and picked up again.
- Walking into a ball dribbles it. Beside a ball a button shoots it in the direction in which the player walks or looks, harder while sprinting.
- Balls roll out, bounce off walls, fences, posts and vehicles, and are pushed by the player's vehicle.
- A ball in one of the goals counts as a goal and then lies on the penalty spot again.
- All players see and kick the same balls.

### Assumptions (not yet confirmed by the owner)

- Other players share the balls.
- Nobody counts the goals, and there are no teams.
- Water stops a ball like a fence, so that none is lost.
- A ball that nobody has touched for 15 minutes goes back to its pitch or into the bag.

## Capabilities

### New Capabilities

- `football`: how balls roll, how they are kicked, and goals.

### Modified Capabilities

- `devices`: the football in the bag.
- `multiplayer`: balls are shared, and the server limits kicks.

## Impact

- **Frontend**: new folder `frontend/src/football/`, additions to `gear/`, `online/connection.ts`, `sound/effects.ts`, `icons.css` and `MapScene.ts`.
- **Backend**: `Balls.java` and the message `kick` in `Village.java`. Nothing is stored in the database.
