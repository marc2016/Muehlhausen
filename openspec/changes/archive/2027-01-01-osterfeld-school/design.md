# Design

## Decisions

- **The clock decides everything.** `times.ts` derives phase, lesson, subject and the whereabouts of each pupil and teacher from the village clock. Inside (`schoolday.ts`) and outside (`yard.ts`) ask the same functions, so nobody has to be handed over when the player walks through the door, and all players see the same lesson.
- **One wide floor.** The real building has only a ground floor. Two rows of rooms along a corridor keep every room visible without changing scenes. The walls in front of the back rooms are cut off, and the doors of the front rooms are open, so that one sees who walks behind them.
- **People keep to ways.** Every place has a way to the door of its room, which a test walks for obstacles. That needs no search for paths.
- **Pupils outside exist only near the view**, as creatures like the postman.
- **Look by number.** `school.json` names the buildings by their number in `world.json` and changes only their look. Nothing is added to or taken from the list.
- **Letters as dots.** Large buildings are painted by a worker that has no font.

## Risks

- The holidays are a table until the beginning of 2030 and have to be continued.
