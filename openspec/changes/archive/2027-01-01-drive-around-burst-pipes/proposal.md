# Drive around burst pipes

Issue: #504
Version: patch

## Why

Cars queue behind a burst pipe and never get past. They wait so close to the hole that they cannot steer around it any more once the other lane is free. Nearby, at the island in the Heerener Straße, cars mostly turn round: the street further north is closed, so it was left out of the traffic, and the island was the only place to turn.

## What Changes

- Cars wait further away from an obstacle, go back if they stand too near, and go first when they are on the other lane already.
- The post, craftspeople, sweepers and snow ploughs drive around a burst pipe.
- No pipe bursts right at a junction, where nobody could get around it.
- Cars drive on to a closure and turn round there.
- Drivers can keep to one-way streets. The map names none yet; the arms beside the island follow with #505.

## Capabilities

### Modified Capabilities

- `traffic`: getting around obstacles and turning at closures

## Impact

- `frontend/src/vehicles/traffic.ts` and `roads.ts`, `frontend/src/map/oneways.ts`, `post.ts`, `rounds.ts` and `service.ts`, `frontend/src/crafts/sites.ts`
- The map stays as it is
