# Design

## Decisions

- `momentOf` turns the time into what the village needs to know: season, lights, rockets, night and greeting. A further feast is a few lines there and its drawing.
- The Christmas tree gets its place from `build_map.py`, because only that knows what is free. Outside its season it is neither drawn nor in the way.
- The night is one dark layer over the map with lights added on top. It belongs to New Year only; a day and night for the whole year is not part of this change.
- Rockets are drawn above the village, although one looks down on it. That is not true to perspective, but it is how fireworks are recognised.
- There are no flashes of the whole screen, because they can harm people with photosensitive epilepsy.

## Risks / Trade-offs

- [Each player sees other rockets] → They change nothing in the game, so the server need not know them.
