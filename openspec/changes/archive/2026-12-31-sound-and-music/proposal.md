# Proposal

Issue: #46

## Why

The village is silent. The owner asked for sound effects and background music, and prefers generated sound over recordings.

## What Changes

- Steps, doors, vehicles, animals, the stream, birds, finds, errands and fireworks can be heard.
- Cars, tractors and combine harvesters get a horn and bicycles a bell, by key H and by a button.
- Each season has its own quiet piece of background music, with pauses in between.
- One button switches between everything, effects only, and silence. The choice is kept in the browser.

### Assumptions (not yet confirmed by the owner)

- The music is composed for the game and played by code, because no key for a music generator is available. Generated files can replace it later.
- The style is calm and simple, to go with the look of the game.
- Vehicles of other players are not heard yet, and nobody reacts to the horn.

## Capabilities

### New Capabilities

- `sound`: what can be heard in the game, and how the player turns it off.

### Modified Capabilities

None.

## Impact

- **Code**: new folder `frontend/src/sound/`; the map, the house, the errands and the fireworks report what happens.
- **Files**: no sound files and no licences, since everything is made by the browser.
