# Proposal

Issue: #591
Version: patch

## Why

The snowmen are about twice as tall as an adult. The owner wants them "not so huge", and of different sizes, some a little larger than a figure.

## What Changes

- Snowmen come in three sizes: as small as a child, a little smaller than an adult and a little larger than one. In gardens all three stand about, and chance decides when a player builds one.
- In gardens it takes up less ground.

### Assumptions (not yet confirmed by the owner)

- The exact sizes: about 18, 23 and 31 units with the hat, where an adult without a hat has 25.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `devices`: the size of a snowman that a player builds.
- `village-map`: the size of the snowmen in gardens.

## Impact

- **Frontend**: the picture in `marks/look.ts`, and the room it takes in `map/winterDecor.ts`; `marks/tools.ts` picks the size of a built one.
