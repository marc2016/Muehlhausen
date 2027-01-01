# Design

## The plan lies over the finished map

Houses get their look and their residents from their place in the list, and plants come from one
random sequence. A change in the middle of the build would therefore move things all over the
village. So `estate.py` works on the finished map: halls are changed in place, new ones come
last, and the estate has its own random numbers for each row of bays.

## The plan is read by eye

The aerial images are not part of the repository. `estate.json` holds what was read from them:
outlines of halls and yards, rows of bays, fences, and each thing in the yards. What the firms do
is invented, and so are the signs; no real company is named except the municipal works, whose
name comes from OpenStreetMap.

## Fronts are written as a string

`oooeoo_gg_s` is a front from left to right: offices, entrance, wall, gates and a small door.
That keeps about sixty halls readable and lets each look different.

## Large halls consist of pieces

The logistics centre measures 144 by 289 metres, far more than a texture can hold on phones. It
consists of eight buildings that know on which sides the hall goes on. Patterns on the roof
follow a grid of the world, so they fit together.

## Cars keep off the lanes

OpenStreetMap has the lanes in the car parks. A bay that touches a lane is left out, so that
traffic gets through.

## Signs without a font

Large pictures are painted in a worker, which has no fonts. The letters on the halls are
therefore dots in a table.
