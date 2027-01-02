# Proposal

Issue: #668
Version: patch

## Why

The flames on a burning paper bin look odd. They are twice as wide as the bin, hang in front of it with a hard straight lower edge, and jump from picture to picture. The smoke above them is made of plain squares.

## What Changes

- The flames come out of the opening of the bin and are no wider than it. On the straw bale and the heap of leaves they lie on top, with a round lower edge.
- The flames flicker in a loop without jumps, and sparks fly up from them.
- The smoke begins at the tips of the flames and consists of round puffs.

## Capabilities

### Modified Capabilities

- `vehicle-jobs`: how a small fire looks.

## Impact

- **Code**: `frontend/src/jobs/art.ts`, `frontend/src/jobs/fire.ts`
- **Server**: none
