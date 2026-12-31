# Proposal

Issue: #240

## Why

The fire engine and the police cars can be driven, but there is nothing to do with them. The owner wants jobs for whoever gets into such a vehicle, with navigation to the place, such as rescuing a cat from a tree or putting out a small fire.

## What Changes

- Whoever drives a vehicle that has jobs sees a small button with the next job. Nothing starts by itself, because the owner also wants to just drive around.
- After taking on the job the navigation leads there. The same button then cancels it.
- Fire brigade: rescue a cat from a tree with the ladder, and put out a small fire with the hose.
- Police: bring home a dog that ran away, ask for quiet where music is too loud, and return a lost purse.
- Each job pays 10 Taler.
- Other vehicles can add jobs of their own. Farm machinery has none for now.

The owner asked for jobs by button, a way to cancel them, the cat and the fire. The police jobs were left open; the owner approved all jobs on pictures, together with the pay.

### Assumptions (not yet confirmed by the owner)

- Each player has their own jobs, and others do not see the cat or the fire.
- A running job is not kept when the page is closed.
- Ambulance, tow truck, bus and winter service follow later.

## Capabilities

### New Capabilities

- `vehicle-jobs`: jobs for the drivers of service vehicles.

### Modified Capabilities

- `village-shop`: jobs earn Taler, too.

## Impact

- **Code**: new folder `frontend/src/jobs/`, used by `MapScene.ts`; the saved game counts the jobs in `jobs`. The server stays as it is.
