# Proposal

Issue: #389

## Why

The people in the village walk around without a goal, at three in the morning as well as at noon. The owner wants them to be out as real people are: with a daily routine such as walking the dog, taking a walk and shopping, and not late at night.

## What Changes

- How many people are outside follows from the time of day and the day of the week. Late at night nobody is.
- They leave their houses for a reason: to go to work, walk the dog, take a walk, shop in the village shop or visit somebody. Then they go home and in at their door.
- Dogs walk on a leash and can be petted. Whoever has been shopping carries a bag.
- When it gets late, those who are still out go home.
- Their greetings fit the time of day and what they are doing.
- Fewer cars drive late at night, nobody waits for a bus then, and the skaters on the lake go home when it gets dark.

### Assumptions (not yet confirmed by the owner)

- The times: the first are out from five, the last are home by eleven. On Sundays and holidays nobody goes to work, and people shop in the morning only. For players the shop stays open.
- While New Year is celebrated, people stay out until two.
- No more people than before: at most ten near the player.
- Buses go on driving at night.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `passers-by`: a daily routine with reasons to be outside, nobody late at night, and leaving and entering through doors.
- `traffic`: the number of cars follows the time of day.
- `buses`: nobody waits at the stops late at night.

## Impact

- **Code**: new `routine.ts`, `outings.ts`, `leash.ts` and `bag.ts` in `frontend/src/map/`; `passers.ts`, `life.ts`, `skaters.ts`, `traffic.ts`, `buses.ts` and `MapScene.ts`. The server stays as it is.
