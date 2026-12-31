# Proposal

Issue: #127

## Why

The owner wants to camp anywhere with a tent from the bag, light a campfire, roast marshmallows over it, and prepare food on a camping stove. From picture proposals they chose all of it: three tents, eleven dishes, sleeping, a guitar and looking at the stars.

## What Changes

- Players pitch one of three tents in one of five colours wherever there is room, and take it down again. With the tent come logs to sit on, a fireplace and a table with a camping stove.
- They collect firewood under trees near the camp and light the fire, which lights up the night for a while.
- Over the fire six dishes are roasted by holding a button and letting go in time; on the stove five dishes are cooked by picking them from a list.
- Food lies in a pantry in the bag. Eating well and sleeping in the tent make sprinting last longer for some minutes.
- On the logs players play the guitar, and at night they look at the stars.
- Others see the camp and what is done there, and may use it.

### Assumptions (not yet confirmed by the owner)

- Everybody has the tents and the stove, and pitching a tent fills up the pantry, until the village shop (#132) sells all this.
- Each player has one camp. Others see it as long as that player is online.
- Nobody camps on roads, tracks, water or fields.
- The time in the village is the same for all, so sleeping does not skip the night.

## Capabilities

### New Capabilities

- `camping`: the camp, its fire, sleeping, the guitar and the stars.
- `cooking`: the pantry and the dishes.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/camp/`, `play/pantry.ts`; `MapScene.ts`, `map.ts` (seats and obstacles that come and go), the bag, the saved game (`camp`, `pantry`), and optional fields `camp` and `pose` in the messages between game and server (`connection.ts`, `others.ts`, `Village.java`).
