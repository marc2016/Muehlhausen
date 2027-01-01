# Draw halls and large vehicles beside the game

Issue: #441

## Why

A debug report from an iPhone in the industrial area shows 82 stutters of up to
241 ms with the cause "Häuser und Dinge" and 13 of up to 82 ms with the cause
"Fahrzeuge", while the game needs 3.7 ms a frame. In the test browser the
picture of one hall takes 40 ms and that of a large vehicle 8 ms, each drawn in
one piece when it is first seen. A fallen tree also stops the helpers that draw
the ground, because it uses a command they lack; from then on the game draws
the ground itself.

## What Changes

- The pictures of buildings with more than 200 m² of ground are drawn by a
  helper and shown once they are there. They are asked for 60 m before they come
  into view. Without a helper the map draws them itself, as before.
- The picture of a vehicle is drawn over several frames within the time that
  vehicles have each frame; until it is there the one before is shown.
- The fallen tree is turned pixel by pixel, and a test draws every large object
  of a building site the way the helpers do.

## Impact

- `frontend/src/map/map.ts`, `painter.ts`, `paint.ts`, `paint.worker.ts`,
  `works.ts`, `frontend/src/MapScene.ts`
- `frontend/src/vehicles/model.ts`, `fleet.ts`
- A hall can appear a moment after the ground around it. Not measured on a real
  phone or in Safari.
