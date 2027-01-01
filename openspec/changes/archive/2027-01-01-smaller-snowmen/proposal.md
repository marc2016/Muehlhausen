# Proposal

Issue: #591
Version: patch

## Why

The snowmen are about twice as tall as an adult. The owner wants them "not so huge".

## What Changes

- A snowman is a little smaller than an adult, both in gardens and when a player builds one.
- In gardens it takes up less ground.

### Assumptions (not yet confirmed by the owner)

- The exact size: 22 units with its hat, where an adult without a hat has 25.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `devices`: the size of a snowman that a player builds.
- `village-map`: the size of the snowmen in gardens.

## Impact

- **Frontend**: the picture in `marks/look.ts`, and the room it takes in `map/winterDecor.ts`.
