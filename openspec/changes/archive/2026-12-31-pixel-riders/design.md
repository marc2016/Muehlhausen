# Design

## Context

Vehicles are shapes of small cubes, drawn from 32 directions. The ground is seen from straight above, so a head as deep as it is wide shows as much of its top as of its face. Each cube is lit by the side it shows, which gives stripes on slopes and in slanted views.

## Decisions

- **Head and body are a shape of their own** (`Model.figure`), drawn in the same pass but with half the depth on the screen. So the face shows and less of the helmet's top. Arms and legs stay in the shape of the vehicle, because hands and feet have to meet handlebar and pedals.
- **One shape for all directions.** The depth is halved while drawing, not in the shape. Otherwise each of the 32 directions would need its own cubes, which takes long enough to be felt while riding.
- **Flat colours for riders**: one tone, with a strip of shade on the right as on the figure on foot.
- **The face is put on afterwards**, at whole pixels for each direction: two eyes from the front, one from the side, none from behind. As part of the shape it falls apart in slanted views.

## Alternatives

Marc saw a flat figure with four sides, an angular one, and one with pixels twice as large, and chose the round one.
