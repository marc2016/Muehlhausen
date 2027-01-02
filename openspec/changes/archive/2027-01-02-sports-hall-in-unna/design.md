# Design

## Decisions

- **A look for a building of the data.** `landmarks` take a building out of the list and place it anew, which would change the numbers of all after it. `looks` in `town.json` names a building by a point inside it and only adds to its entry.
- **The annexes are buildings of their own.** They have the same look without a sign, and are drawn lower.
- **The room is a shop without shelves.** So walking, the door and what stands in the way need no new code.
