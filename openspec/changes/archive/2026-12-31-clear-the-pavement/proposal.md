# Clear and grit the pavement

Issue: #339

## Why

The winter service clears the streets, but nobody cares for the pavements. Residents should come out now and then, clear the snow in front of their house and grit it, and the player should have a snow shovel to do the same.

## What Changes

- In winter, residents come out of their front doors, clear the pavement in front, grit it with a bucket or a small spreader, and go in again. After snowfall more of them come, and some bring a helper who sweeps.
- A red snow shovel: as long as its button is held, the player pushes a free lane while walking.
- A bucket of grit for the player. Whoever grits in front of a home gets three Taler.
- Three heaps of snow make a snowman, which stands for a day.
- Cleared pavement shows the real slabs below the snow.

The player chose all eight of the pictures that were proposed, with the red shovel.

## Capabilities

### New Capabilities

- `pavement-clearing`: residents who clear and grit, and how cleared pavement looks.

### Modified Capabilities

- `devices`: the snow shovel and the bucket of grit.
- `village-marks`: lanes, grit and snowmen are shared with all players.

## Impact

Frontend: new `map/residents.ts`, `map/slabs.ts` and `map/slabsview.ts`; changes in `gear/`, `marks/`, `play/goods.ts` and `MapScene.ts`. Backend: two more kinds of marks and a higher limit for cleared places in `Marks.java`; no change of the database.
