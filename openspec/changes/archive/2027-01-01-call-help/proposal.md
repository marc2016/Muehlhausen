# Proposal

Issue: #483
Version: minor

## Why

The owner wants to call craftspeople, the fire brigade and the police with the phone, as it is already possible with the sweeper. Until now these were only jobs for whoever drives the vehicle, and nothing happened in the village without one.

## What Changes

- Things happen in the village: a small fire or a cat in a tree, something for the police, and something broken. There is always one of each kind.
- Under "Dienste" in the app "Rufen" the fire brigade, the police and the craftspeople are always listed, like the sweeper.
- Beside the place the player can call them. Further away the button is greyed out, and the app says how far the nearest place is and leads there.
- The vehicle comes along the streets, somebody gets out, does the work and drives on. The player gets 2 Taler for the report.
- Whoever drives such a vehicle is offered this place first as a job.

### Assumptions (not yet confirmed by the owner)

- "A few metres" are 20 metres, also for the gully (60 until now).
- Calling costs nothing and each report pays 2 Taler, as for the gully.
- Everybody has their own places; other players do not see them.

## Capabilities

### Modified Capabilities

- `calling-services`: the fire brigade, the police and craftspeople can be called; greyed out buttons.
- `vehicle-jobs`: what has happened in the village is offered first.

## Impact

- **Code**: new `frontend/src/jobs/troubles.ts` and `frontend/src/calls/help.ts`; `panel.ts`, `sweeper.ts`, the jobs, `crews.ts` and `MapScene.ts`. The server stays as it is.
