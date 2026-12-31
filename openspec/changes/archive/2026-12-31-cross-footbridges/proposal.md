# Proposal

Issue: #189

## Why

The owner could not walk across a bridge over the Mühlbach. A check of every place where a way crosses a stream found three footways on which one gets stuck.

## What Changes

- The sides of a bridge stop the character only at the rail itself, no longer in the whole square metre around it. On the narrow footbridge of the Mühlpfad these had closed the way.
- Paved footways count as bridges over water, like all other ways.
- The wall of a pipe does not stand on a path.
- A test walks across the bridges of the real map.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: every bridge can be crossed.

## Impact

- **Code**: `frontend/src/map/map.ts`; one wall of a pipe moves in the map.
