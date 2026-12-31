# Proposal

Issue: #332

## Why

The owner wants to fly the sleigh of Father Christmas, but as something one has to earn. He chose this idea: on 24 December lost presents are hidden in the village, and whoever finds all of them may fly the sleigh once.

## What Changes

- On 24 December ten presents lie in the gardens and behind the houses of the village. Father Christmas asks for help, and the to-do list counts the presents and leads to the area of the next one.
- Once all are found, the sleigh with its reindeer comes down from the sky near the player. The player flies it with the controls of the helicopter, for five minutes.
- When the time is over, the sleigh lands by itself. Father Christmas says thank you and flies away in it.
- Other players see who flies the sleigh.

### Assumptions (not yet confirmed by the owner)

- Ten presents, within about 550 metres of the place where the game begins, in other places every year but in the same ones for everybody. Each player finds all of them for themselves.
- Five minutes in the air, once a year. Whoever lands earlier can get in again and use up the rest on the same day. Time on the ground does not count.
- The sleigh has one seat for players.
- While the sleigh is with a player, Father Christmas does not fly through their view.

## Capabilities

### New Capabilities

- `christmas-presents`: the lost presents and the flight with the sleigh.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/christmas/` and `frontend/src/vehicles/sleigh.ts`; `helicopter.ts` flies different craft; `fleet.ts`, `kinds.ts`, `pocket.ts`, `santa.ts`, `map/sleigh.ts` and `MapScene.ts`.
- **Saved games**: a new part `presents`. The server stays as it is.
