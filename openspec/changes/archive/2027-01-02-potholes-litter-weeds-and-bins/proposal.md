# Proposal

Issue: #689
Version: minor

## Why

Marc wants more to do in the village: potholes that are mended, litter that is picked up, weeds that spread and have to be removed, bins of the inner city of Unna that are emptied, and graffiti that is painted over.

## What Changes

- Potholes come up in the streets, litter and weeds on the pavements, graffiti on bare walls, and the bins of the inner city get full. The same ones for all players.
- On foot a player mends, picks up, weeds, empties or paints over them stroke by stroke, and gets some Taler.
- What a player has tidied is gone for everybody.
- Each of the five is one task in the to-do list and leads to the nearest place.
- Whoever drives through a pothole is slowed down by it.

### Assumptions (not yet confirmed by the owner)

- 5 Taler for a pothole, 4 for a wall, 2 for litter and for a bin, 1 for each handful of weeds.
- No tool is needed, and everybody can do it on foot. The occupation with a vehicle is #688.
- Nothing grows in winter.
- The graffiti are words such as "MOIN" and animals; they name nobody.

## Capabilities

### New Capabilities

- `village-cleaning`: what makes the village untidy, and how players tidy it.

### Modified Capabilities

- `village-marks`: what was tidied is seen by all.

## Impact

- **Code**: new `frontend/src/tidy/`; `MapScene.ts`, `marks.ts`, `goods.ts`, `action-icons.ts`
- **Server**: a new kind of mark, `tidied`. The database stays as it is.
