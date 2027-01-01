# Design

## Decisions

- **The origin stays and the west has negative coordinates.** Saved games, notes, marks and the hand-made files in `tools/map/source/` hold places in metres from the old corner. Moving the origin would have meant to change them all, on every server.
- **The west is built on its own and then joined.** Many steps of `build_map.py` draw from one sequence of random numbers over the whole map, so one larger map would have rearranged every garden in Mühlhausen. `area_west.py` describes the second part, which overlaps the first by 64 metres, and `join.py` sews the two together at the old rim. Both parts are built at the same time in two processes.
- **A house on the old rim comes from the west,** where it is whole, and keeps the number it had.
- **Ground patterns are moved by a multiple of their length** for negative places, because the remainder of a negative number would mirror them.
- **Trains of the main line carry people only as far as the last station on the map.** There they get off by themselves, because the train leaves the map.
- **Only houses that can be recognised on a photo get a real look.** Features were read by eye; no photo was traced and none is part of the game.

## Risks

- The map files are about a third larger. They are fetched while the title is shown.
