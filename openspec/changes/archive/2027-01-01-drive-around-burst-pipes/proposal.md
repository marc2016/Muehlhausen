# Drive around burst pipes, and one-way arms beside the island

Issue: #504, #505
Version: patch

## Why

Cars queue behind a burst pipe and never get past. They wait so close to the hole that they cannot steer around it any more once the other lane is free. Nearby, at the island in the Heerener Straße, cars drive both arms in both directions and mostly turn round: the street further north is closed, so it was left out of the traffic, and the island was the only place to turn.

## What Changes

- Cars wait further away from an obstacle, go back if they stand too near, and go first when they are on the other lane already.
- The post, craftspeople, sweepers and snow ploughs drive around a burst pipe.
- No pipe bursts right at a junction, where nobody could get around it.
- The arms beside the island are one-way, south in the west and north in the east, without a line in the middle.
- Cars drive on to a closure and turn round there.

## Capabilities

### Modified Capabilities
- `traffic`: getting around obstacles, one-way streets and turning at closures
- `village-map`: one-way streets without a line in the middle

## Impact

- `frontend/src/vehicles/traffic.ts` and `roads.ts`, `frontend/src/map/oneways.ts`, `post.ts`, `rounds.ts` and `service.ts`, `frontend/src/crafts/sites.ts`
- `tools/map/source/markings.json` and the built map
