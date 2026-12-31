# Proposal

Issue: #350

## Why

The owner wants to let paper lanterns rise into the sky, carried by a tea light. It suits New Year's Eve, when people are out in the dark anyway.

## What Changes

- The bag holds a sky lantern. The first press lights its tea light, and it glows in the hand; the second lets it go.
- It rises slowly, drifts away with the wind, gets smaller and burns out after four minutes. In the dark its paper shines and lights what is around it.
- The paper has six colours that take turns.
- All players see the same lanterns in the same places.

### Assumptions (not yet confirmed by the owner)

- Other players see the lanterns, too.
- Lanterns never run out, can be used all year and at any time of day, and each account can have 20 in the sky.

## Capabilities

### New Capabilities

- `sky-lanterns`: how lanterns fly and shine.

### Modified Capabilities

- `devices`: the lantern in the bag.
- `village-marks`: lanterns are marks, of which many may start in one place.

## Impact

- **Frontend**: new folder `frontend/src/lanterns/`, additions to `gear/`, `marks/` and `MapScene.ts`.
- **Backend**: the kind `lantern` in `Marks.java`.
