# Design

## Context

The map was 1408 by 1536 metres, with places counted from its north-western corner. Games, notes and other parts of the code hold such places.

## Decisions

- **Grow to the south only.** The corner stays, so every place keeps its numbers. Growing to the east as well would only be needed for the part beyond the motorway.
- **The village stays as it is.** Its trees, houses and fences depend on a sequence of random numbers. The valley has sequences of its own, and the numbers of the factories that the old edge had cut are kept in a table. A comparison with the old map shows no difference in the village except in the edge of one track beside the old border.
- **Decks are things, not ground.** A viaduct is cut into pieces of 32 metres that are drawn above everything else. While the player is below one, it turns transparent. As ground it would hide neither people nor trees below it.
- **Motorway closed by its surface and rails.** Its squares are solid, so nobody needs a rule of their own.
- **Streams end at the dam.** They run in a pipe below it and below the tracks at its foot, as in reality.

## Risks

- The larger map has four times as many parked cars and more places for animals, which made the start slower at first. Vehicles that are far apart are now ruled out before measuring, and frogs look for water first. Start and work per frame are then about the same as before the change, measured side by side on one machine.
