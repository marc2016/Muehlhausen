# Proposal

Issue: #558
Version: patch

## Why

Every three metres of height a bank of turf and stone was drawn across the slopes. On the fields these banks look like grooves. The owner marked seven places on the village map (points 40 to 43, 48, 49 and 52) and wants them gone.

## What Changes

- No banks are drawn on slopes any more, in no season and on no kind of ground.
- Slopes still show by soft light and shade, and by drier grass on the heights, on the ground and on the mini map.
- Plough furrows, rows of plants and the tracks of farm machines stay.

### Assumptions (not yet confirmed by the owner)

- The banks also go from meadows and woods, where the owner marked none, so that none ends at the edge of a field.
- The soft light and shade on the slopes stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: slopes are shown by light and shade only.

## Impact

- **Frontend**: the drawing of the ground in `map.ts`.
