# Design

- **Places in the town:** `besideStreets` and `homes` leave Unna out, because finds and errands must stay where they are in saved games. Jobs are not tied to a number, so they ask for the town as well. Streets of the town are only used while the player is west of its seam, so nothing changes in the villages. Doors of the town are looked up around the player when needed, not at the start of the game, which would take longer.
- **Ambulance jobs** are one trade for both vehicles, like those of the fire brigade. A patient is treated in steps, each a press of the button, with the vehicle nearby. The way to the hospital is only offered in the ambulance and up to 2.5 km from it.
- **The yard** is part of the built map, described in `town.json` and applied last, so no house gets another number.
