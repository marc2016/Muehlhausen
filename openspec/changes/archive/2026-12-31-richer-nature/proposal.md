# Richer nature

Issue: #81

## Why

The village looks tidy but a little bare. Plants that fit their surroundings, insects and small wild animals make it more realistic and atmospheric.

## What Changes

- Grasses, wild flowers, ferns, brambles, shrubs and dead wood grow where they would in reality and change with the season. They sway in the wind and give way to the player.
- Trees are of ten kinds more, such as oak, beech, lime, alder and fruit trees, chosen by the place they stand at.
- Butterflies, bees and dragonflies fly in the warm seasons; seeds, petals and leaves drift through the air.
- Birds, ducks, hares and squirrels live in the village and shy away from the player.

Deer, horses, mice and falling snow are separate changes.

## Capabilities

### New Capabilities

- `vegetation`: what grows where and when
- `wildlife`: insects and shy wild animals

### Modified Capabilities

- `village-map`: kinds of trees

## Impact

`frontend/src/map/` and `frontend/src/MapScene.ts`. The map files and the server stay as they are.
