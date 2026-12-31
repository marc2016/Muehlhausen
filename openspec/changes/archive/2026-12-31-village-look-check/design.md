# Design

## Garages in a row

A building is drawn as a roof as deep as its ground plan and a wall below it. That is right for the garage at the front of a row, but the wall of every garage behind it would stand on the roof of the next one.

The map marks a garage as `rear` when another garage begins exactly where it ends and is at least as wide. The mark is worked out when the map is loaded, so the data of the map needs no new field, and the worker that draws the wide view gets it too, because it builds its own map from the same data.

A rear garage keeps the top edge of its roof, and its roof reaches down to the roof of the garage in front (`shedFrame`). It has no gate and no window. Its foot, which decides what covers what, is unchanged, so the garage in front is still drawn over it.

## Vegetable beds in winter

The bed keeps its brown earth in winter. Snow lies on the four rows, and every other place has a green plant with snow on it.

## Things behind a building

The picture of a building reaches higher than its ground plan, so it hides the ground behind it. Something low that stands there is hidden too, except for its top, which then shows above the roof. `build_map.py` knows how high the pictures of buildings and of low things are (`SMALL`, `on_roof`) and leaves out a thing of which more than a fifth, but not all, would be hidden. It does so after everything is placed, so that nothing else on the map moves. Trees and bushes stay: their crowns behind a roof look right. Things beside a house stay as well.

## Parked vehicles

A garage with its gate on the far side had a car behind it whenever a drive reached the garage at all. Now the slabs of the drive have to lie where the car stands. Tractors on farms and fields stay where they are.
