# Design

## Decisions

- **The map for taxis is used again.** `Ask` in `village.ts` can now limit what is chosen to some places, draw a way, and offer a second answer. Everything else on the map, such as friends, vehicles and the goal of an errand, is hidden then, so that only the line is to be seen.
- **The nearest stop counts, however far the tap is from it.** Badges are small on a phone, and the player thinks of a place, not of a stop.
- **Stops are still known by their name.** A bus lets the player out at the first stop with that name, and the map shows that one.
- **Closing the map is the same as "Ohne Ziel"**, as it was with the list.
