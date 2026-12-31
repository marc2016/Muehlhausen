# Design

- **Beds follow from the map alone.** `Gardens` works them out from the fences, houses and things when they are first needed, in the game and in the worker that paints the ground. They are not stored in `world.json`, so all players see the same beds and a larger map gets them by itself.
- **Beds are lines with a width.** The ground asks for the distance to the nearest bed on its coarse grid, as it does for streets, so that beds have smooth edges at little cost.
- **The distance to a way starts at its reach plus half its width.** `edge_field` started at the reach alone and then took off half the width, which made everything in the rectangle around a way look close to it.
