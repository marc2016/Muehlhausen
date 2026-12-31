# Design

## Context

Houses are entered through `HouseScene`, which draws a made-up interior. The saved game is kept in the browser and on the server without the server understanding it. The food and its pantry come with camping (#127).

## Decisions

- **The balance is derived.** Taler = 10 × errands + 2 × finds + bottles − spent. Only `spent`, `gear` and the bottles are saved. Whoever played before has earned Taler too, and an old saved game needs no conversion. A stored balance would have to be kept in step in several places.
- **The shop opens after the village is planted.** The map builder draws from one random sequence, so turning the building earlier would have moved thousands of plants.
- **The shop is its own room, not a kind of interior.** Interiors are random; the shop always looks the same, and its shelves have a place where they are used. A shelf is only offered from its front.
- **One panel per shelf.** A list of all 19 goods would scroll on phones; each shelf fits on all of them.
- **Bottles depend on the day.** Their places follow from the date, are the same for all, and each player finds each of them for themselves, like the finds.
- **Others see an empty table.** A camp without a stove says so in an optional field, so that nobody sees a stove that cannot be used.

## Risks

- The saved game is trusted, so a player could give themselves Taler. They have no effect on others.
- The gas cartridge of the drafts is left out, because nothing uses it up.
