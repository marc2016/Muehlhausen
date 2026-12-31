# Proposal

Issue: #206

## Why

The owner wants to take New Year's Eve rockets in hand and fire them. Until now rockets only rise by themselves over the village.

## What Changes

- The bag offers a rocket as a device. Its button lights the fuse; when it has burned down, the rocket rises from the hand and bursts above the player with a hiss and a bang. By night it lights up what is around.
- Each shot uses up one rocket. The bag and the button say how many are left, and the number is part of the saved game.
- Other players see the rocket in the hand, the burning fuse, and the rocket.

### Assumptions (not yet confirmed by the owner)

- Everybody has 10 rockets to begin with, whenever they play. More will be sold in the village shop around New Year, which is a change of its own.
- Rockets can be fired on every day and at every time, as long as there are some.
- Nobody is hurt or frightened by them.

## Capabilities

### Modified Capabilities

- `devices`: adds the rocket.

## Impact

- **Code**: `gear/`, `map/fireworks.ts`, new `play/rockets.ts`, a rule in `play/merge.ts`, and an optional field `rockets` in the saved game.
- **Server**: none; the device is told by its number as the others are.
