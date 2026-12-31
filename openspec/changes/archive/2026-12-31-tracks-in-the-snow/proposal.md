# Leave tracks in the snow

Issue: #300

## Why

In winter the village is white, but nothing that moves through the snow leaves a trace. Tyre tracks and footprints make the snow look like snow, and show who came by.

## What Changes

- Everything on wheels leaves tyre tracks in the snow: what players drive, villagers, buses, the post and farm machines.
- People on foot leave footprints: the player, other players, passers-by and the postman.
- Snow fills the tracks again, soon while it is snowing and slowly otherwise.
- Streets take tracks only where snow lies on them; a plough clears the tracks along with the snow.

## Capabilities

### New Capabilities

- `snow-tracks`: tyre tracks and footprints in the snow, and how they vanish.

## Impact

Frontend only: `frontend/src/map/prints.ts`, `frontend/src/map/printsview.ts`, `frontend/src/vehicles/tyres.ts`, with small changes in `MapScene.ts`, `streetsnow.ts` and `map.ts`. Nothing is sent to the server.
