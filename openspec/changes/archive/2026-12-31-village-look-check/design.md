# Design

## Garages in a row

A building is drawn as a roof as deep as its ground plan and a wall below it. That is right for the garage at the front of a row, but the wall of every garage behind it would stand on the roof of the next one.

The map marks a garage as `rear` when another garage begins exactly where it ends and is at least as wide. The mark is worked out when the map is loaded, so `world.json` and `build_map.py` stay as they are, and the worker that draws the wide view gets it too, because it builds its own map from the same data.

A rear garage keeps the top edge of its roof, and its roof reaches down to the roof of the garage in front (`shedFrame`). It has no gate and no window. Its foot, which decides what covers what, is unchanged, so the garage in front is still drawn over it.

## Vegetable beds in winter

The bed keeps its brown earth in winter. Snow lies on the four rows, and every other place has a green plant with snow on it.
