# Proposal

Issue: #378

## Why

The owner wants a snowball fight: one can form snowballs just like that and throw them around.

## What Changes

- Where snow lies, a player on foot can form a snowball with one press of the device button (T or L2) and throw it with the next. Empty hands are enough, and so is the torch as long as it is off and not needed.
- The snowball flies in the direction in which the player walks or looks, and a little towards somebody who stands there. It flies further from a sprint.
- It bursts on people, houses, trees and vehicles, or on the ground. Snow sticks to whoever was hit for a few seconds.
- Passers-by who are hit complain or laugh, and throw one back.
- Other players see the snowballs and can be hit by them.

### Assumptions (not yet confirmed by the owner)

- Snowballs can be formed only in winter and beside streets that are cleared, not on the ice.
- Nobody is hurt or slowed down, and nobody counts the hits.
- Animals are not hit.
- Snowballs fly over fences, but not over walls and hedges.

## Capabilities

### New Capabilities

- `snowballs`: how snowballs are formed, fly and hit.

### Modified Capabilities

- `devices`: the snowball in the bag, and what the button does with empty hands.
- `multiplayer`: throws are passed on, and the server limits them.

## Impact

- **Frontend**: new folder `frontend/src/snowballs/`, additions to `gear/`, `map/passers.ts`, `online/connection.ts`, `sound/effects.ts`, `map/action-icons.ts` and `MapScene.ts`.
- **Backend**: the message `throw` in `Village.java`. Nothing is stored. An older server closes the connection on this message, so both images have to be updated together, as with the football.
