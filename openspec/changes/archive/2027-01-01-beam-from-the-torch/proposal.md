# Proposal

Issue: #421

## Why

The beam of the torch begins in the middle of the figure, near its feet, and not at the torch. The owner noticed that it does not come out of the lamp.

## What Changes

- The beam begins at the lens of the torch in hand, from all four sides, for grown-ups and children, and follows a jump.
- The lens itself glows.
- While something else is in hand, the light begins at the chest, because no torch is to be seen then.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `devices`: says where the light of the torch begins.

## Impact

- **Code**: `gear/look.ts`, `gear/effects.ts` and `MapScene.ts` in `frontend/src/`. Server and messages stay as they are.
