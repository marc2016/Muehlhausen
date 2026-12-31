# A steady speed test

Issue: #248

## Why

The job "Browser" is red at random and holds up all pull requests: at the furthest zoom the same commit needs 24 or 59 ms per frame.

## What Changes

- Animals and passers-by ask only the vehicles near them what is in the way, instead of all of them for every step. The post does the same in effect.
- The speed test takes the best of up to three rounds, and no longer counts the drawing of what comes into view after zooming out.
- The limit at the furthest zoom falls from 60 to 30 ms.

## Impact

- Specs: `delivery-pipeline`
- Code: `frontend/src/vehicles/fleet.ts`, `frontend/src/map/life.ts`, `footway.ts`, `frontend/e2e/speed.e2e.ts`
