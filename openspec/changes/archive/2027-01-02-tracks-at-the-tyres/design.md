# Design

## Decisions

- **Tracks follow the picture.** `seenOn` in `prints.ts` puts a tyre where `paint` draws it: with the same tilt of the ground and the same `lead` of long vehicles, and moved up to what pulls it as `Fleet` does.
- **No steps.** Pictures have 32 directions. The tracks use the true angle and turn towards that of the picture within a few units of the way, so that they end at its tyres when it goes straight and stay smooth when it turns.
- **The last axle only.** That is the rear one, and the front one when going backwards.
- **Tyres from the model.** `axlesOf` finds rubber in the lowest cells of a model, once per kind of vehicle. Small wheels below drawbars leave nothing. What cannot be found so, such as runners, stays in a table.
