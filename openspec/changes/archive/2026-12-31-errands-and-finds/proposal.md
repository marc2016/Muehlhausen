# Proposal

Issue: #17, #20, #21, #22

## Why

Players can walk through the village and see each other, but there is nothing to do. The owner chose errands and finding things as the first mechanics (#5), and asked for an inventory and saved games. All four share one state and one part of the screen, so they are one change.

## What Changes

- **Finds (#21)**: 64 things of eight kinds lie in the village. Walking over one picks it up.
- **Errands (#20)**: an exclamation mark hangs over three doors. Whoever lives there asks to bring something to another house. An arrow shows the way.
- **Bag (#17)**: the player opens a bag that shows what they carry, which finds they have and how many errands they have done.
- **Saved games (#22)**: place, bag and errands are kept in the browser and on the server. A code moves the game to another device. No account is needed.

### Assumptions (chosen without asking, easy to change)

- Everybody finds everything on their own: nobody can take a thing away from others, and it does not come back.
- One errand at a time, without a time limit and without money, because there is nothing to buy.
- The bag has no limit.
- The villagers are invented and have first names only, because the houses are real.
- Errands are the player's own. An errand that several players solve together would be a change of its own.

## Capabilities

### New Capabilities

- `finds`: what can be found in the village and what the bag shows.
- `errands`: how errands are given, guided and completed.
- `saved-games`: what is kept between visits, where, and how it moves to another device.

### Modified Capabilities

None.

## Impact

- **Code**: `frontend/src/play/`, a few calls in `MapScene.ts`, `SaveController` in the backend, a volume in `compose.yaml`, the backend's Dockerfile, smoke test and README.
- **Dependencies**: none.
- **Systems**: the backend now needs a volume at `/data` to keep saved games across updates.
