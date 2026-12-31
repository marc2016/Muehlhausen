# Proposal

Issue: #264

## Why

The owner wants to let small ducks and paper boats go in the Mühlbach. He has seen sketches and chose everything on them, including the race and the candles.

## What Changes

- The bag holds a toy duck and a paper boat. Taking one asks which: ducks in five colours and four costumes, boats of white paper, of newspaper, or coloured with a flag.
- At the bank of a stream the player puts the toy on the water. It drifts down the real stream, turns, keeps away from stones and passes below bridges. All players see it in the same place.
- A race on the Mühlbach: toys put in just above the line "Start" wait there for 20 seconds and then go together to the line "Ziel". Each player hears the place of their toy. The race is a place on the map and for the navigation.
- When it is dark, each paper boat carries a burning candle.

### Assumptions (not yet confirmed by the owner)

- "Small ducks" are toys, since real ducks live in the village already.
- Toys never run out, stay for 15 minutes, and each account can have eight in the water.
- Which toy wins is chance; nobody can steer.

## Capabilities

### New Capabilities

- `stream-toys`: how toys drift, the race, and the candles.

### Modified Capabilities

- `devices`: duck and paper boat in the bag.
- `village-marks`: toys are marks, of which many may start in one place.

## Impact

- **Frontend**: new folder `frontend/src/toys/`, additions to `gear/`, `marks/`, `navigation/places.ts` and `MapScene.ts`. `GameMap.stones` tells where the stones are that it draws.
- **Backend**: the kind `toy` in `Marks.java`, and the field `toy` of the device in hand.
