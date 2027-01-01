# Proposal

Issue: #431

## Why

The owner chose all nine ideas for craftspeople. The last one is to be a craftsperson: whoever drives the van can take on repairs.

## What Changes

- Vans offer four jobs in turn: a fence with loose boards, a flickering street lamp, missing tiles on a roof and a burst pipe.
- Each is mended on foot with a few presses of the button, with the van nearby. On ladders and roofs the player is seen up there.
- Each job pays 10 Taler.

### Assumptions (not yet confirmed by the owner)

- All vans have these jobs, not only the orange ones, because they are the same kind of vehicle.
- Other players see the one who works on the ground, and do not see the damage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicle-jobs`: jobs of the craftspeople.

## Impact

- **Code**: new `frontend/src/jobs/repairs.ts`; `crafts/crews.ts` tells where there is work, `player.ts` knows how high somebody stands, `goods.ts` has the pay.
- **Protocol and server**: unchanged.
