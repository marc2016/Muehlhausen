# Proposal

Issue: #562
Version: minor

## Why

On the farm at the Mühlhauser Berg stands a barn of 37 by 20 metres that the game drew as a long house with windows and a front door. The owner says that it is a barn in which farm vehicles can stand.

## What Changes

- The barn has the plan and the roof of the aerial image: red metal, dark to the north and faded to the south. Its front has boards, a closed part with a sliding door, and four open bays.
- In the bays stand a baler, a tractor and a large tractor, with their front to the yard. The fourth bay is free. One can walk in, drive the machines out and park others inside.
- The trees between the barn and the fence are gone, so that there is room to turn. Bales, pallets and a water tank stand beside it.
- No snow lies on vehicles below a roof, here and in the fire station.

### Assumptions (not confirmed by the owner)

- There is no photo of the front, so the bays, the closed part and the things around it are invented.
- The barn can no longer be entered through a front door, and the rooms that the game made up for it are gone.

## Capabilities

### New Capabilities

- `machine-barn`: the barn with open bays and the machines in it.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/machine_shed.py` and `source/machine_shed.json`, applied last, so that nothing else moves. A new ground, `barn`.
- **Frontend**: `frontend/src/map/machineshed.ts`, with small hooks in `map.ts`, `MapScene` and `parked.ts`.
- **Backend**: none.
