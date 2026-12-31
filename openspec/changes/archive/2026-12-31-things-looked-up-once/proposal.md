# Proposal

Issue: #316

## Why

In the furthest view many things move, and for each of them the game asks which houses, bushes and hedges stand in front of it. A thing near several of them was looked up once for each, in every frame.

## What Changes

- Within one frame each thing is looked up once, however many cars, people and animals are near it.

Measured in the test browser while walking in the furthest view: this part went from 617 to 494 ms of 8 s. That is a small step. Since the issue was written, the vehicles (#309) and the trains (#333) have taken most of the time out of zooming; the browser test now measures 22 ms per frame while zooming out and 6 ms in the furthest view.

### Left out

- Remembering the pictures of things between frames, and getting the vehicles' pictures for the next step ready before it is shown: #364.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: things in front of what moves are looked up once per frame.

## Impact

- **Code**: `frontend/src/map/map.ts` (`covers`). Nothing looks different.
