# Proposal

Issue: #416

## Why

The owner wants to call services with the phone, for example to have a blocked gully cleared, and to get Taler for it. Until now players could only clear a gully by driving the sweeper themselves.

## What Changes

- The app "Rufen" has two parts: "Dienste" and "Fahrzeuge".
- Under "Dienste" the player reports a blocked gully nearby. A villager comes with the sweeper, frees it and drives on.
- Whoever has reported it gets 2 Taler, once for each gully.

### Assumptions (not yet confirmed by the owner)

- Calling costs nothing. Reporting pays less (2 Taler) than clearing the gully oneself (5 Taler).
- The player has to be within 60 metres of the gully; from further away the app leads there.
- One report at a time.

## Capabilities

### New Capabilities

- `calling-services`: what others do for the village when a player calls.

### Modified Capabilities

- `street-sweeping`: a gully freed after a report stays free.

## Impact

- **Code**: new `frontend/src/calls/sweeper.ts`; `panel.ts`, `gullies.ts`, `MapScene.ts` and the saved game (`reports`). The server stays as it is.
