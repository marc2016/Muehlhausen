# Proposal

Issue: #531
Version: minor

## Why

The fire station stood in the village as a small house on a lawn, with flower beds where the vehicles should stand. The owner wants it better, after the aerial image: a very large paved yard and a very large hall with a gate that a vehicle fits through, and some invention around it.

## What Changes

- The station is a hall with the plan and the roof of the aerial image: red metal, the ridge off the middle, the eastern side paler. Its front has one large gate, the name, a siren and floodlights.
- The gate rolls up when the player or a vehicle comes close. Behind it stands the fire engine, and one can drive in and out. Nobody is shut in or hit by the gate.
- A paved yard of 17 by 17 metres takes the place of the lawn, with the drain across it, a lane to keep free, a hedge along the lane and the way out at the corner to the Dreishofstraße. In winter it is kept clear of snow.
- Around it stand a mast for drying hoses, a roof with a pump trailer, a wall of boards to practise at, a hydrant, a flag, a sign, a bench and a barbecue. The eastern half of the yard and the lawn beside it stay free for feasts.
- The rooms of the station stay as they are; its door is now beside the gate.

### Assumptions (not confirmed by the owner)

- There is no photo of the front, so front, signs and everything around the yard are invented. The aerial image shows only a white trailer beside the hall.
- The drive that OpenStreetMap has on the yard is left out, as the image shows one paved yard.

## Capabilities

### New Capabilities

- `fire-station`: the fire station, its gate and its yard.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/firehouse.py` and `source/firehouse.json`, applied last, so that nothing else moves. A new ground, `forecourt`.
- **Frontend**: `frontend/src/map/firehouse.ts`, with small hooks in `map.ts`, `MapScene`, `fleet.ts` and `parked.ts`.
- **Backend**: none.
