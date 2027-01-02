# Design

## Decisions

- **Four buildings side by side.** The game only knows upright rectangles, and the real outline is long and bent. So the centre stays in the pieces that the map data gave it, moved a little, and the ramp joins them. Each names its `part` in `world.json`.
- **No number changes.** The pieces are found by a point inside them, as other work on the town may add buildings before them.
- **The roof fills the plan.** Each picture is as high as its plan is deep, so the tall centre hides neither the railway north of it nor its own neighbours.
- **The round end is bent from a straight front.** It is drawn flat and then put down column by column, so signs and windows follow the bend. It works on the canvas of the helper too, which has no curves.
- **The ground comes last.** Yard and square are laid over the finished map, like those of the school, so that nothing else moves.
