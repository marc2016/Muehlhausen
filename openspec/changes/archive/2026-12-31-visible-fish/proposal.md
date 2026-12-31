# Proposal

Issue: #209

## Why

The owner wants to fish and to see the fish: faintly, below the surface of the pond, coming up from time to time. The rod is in the bag already, but the water looks empty and what bites has nothing to do with the place.

## What Changes

- Fish swim in the ponds and streams of the map. They are faint shapes below the surface, and now and then one comes up, shows its colours and leaves rings.
- When the float lies in the water, a fish that swims near comes to it and is the one that bites. Where fish are near, they bite sooner.
- The ponds have kinds of their own: rudd, perch, tench, carp and pike. The streams keep theirs.

### Assumptions (not yet confirmed by the owner)

- Everybody has the rod from the start, as before.
- Each player sees fish of their own, as with the other animals.
- The small ornamental ponds in gardens are not for fishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `wildlife`: fish in ponds and streams.
- `devices`: which fish bites, and when.

## Impact

- **Frontend**: new file `frontend/src/map/fish.ts`, additions to `gear/` and `MapScene.ts`.
- **Backend**: none.
