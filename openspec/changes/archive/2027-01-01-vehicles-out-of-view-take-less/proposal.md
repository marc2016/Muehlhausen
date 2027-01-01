# Take less of each frame for vehicles out of view

Issue: #534
Version: patch

## Why

Pictures of vehicles near the view are made ready before they are needed. That took up to 6 ms of every frame, for 20 seconds and more after the start on a slow machine, as many vehicles stand there. It slowed the game down and let the browser test fail now and then.

## What Changes

- Vehicles that nobody sees yet take at most 2 ms of a frame. Those in view keep 6 ms, and while the map is dark nothing changes.

## Capabilities

### Modified Capabilities

- `vehicles`: how much of a frame goes into pictures ahead of time

## Impact

- `frontend/src/vehicles/fleet.ts`
