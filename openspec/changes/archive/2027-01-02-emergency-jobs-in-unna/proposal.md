# Start jobs from the police and ambulance stations in Unna

Issue: #622
Version: minor

## Why

The town of Unna has a police station, an ambulance station and a hospital, but nothing happens there: all jobs begin east of the town, and the ambulance has none at all. Part of #585; covers the ambulance from #265.

## What Changes

- A police car and a police bus stand at the police station, two ambulances and the emergency doctor's car in front of the ambulance station. Those in Mühlhausen stay.
- Jobs of the police, the fire brigade and the craftspeople's fence also begin in the town when the player is there.
- Ambulance and doctor's car get jobs: somebody beside a street has sprained an ankle, feels dizzy or was stung, and is treated on the spot step by step.
- Near the town, the ambulance is also offered to take somebody with a broken arm to the hospital.
- No trees stand in front of the gates of the ambulance station any more, and a paved drive leads from its yard to the Bundesstraße.

### Assumptions (not yet confirmed by the owner)

- Which injuries there are, and that nobody is badly hurt.
- 10 Taler for each job, as for the fire brigade and the police.
- The ambulance cannot be called by phone yet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicle-jobs`: jobs of the ambulance, and jobs in the town.
- `vehicles`: emergency vehicles at their stations.
- `village-map`: the yard of the ambulance station.

## Impact

`frontend/src/jobs/`, `frontend/src/play/spots.ts`, `frontend/src/vehicles/parked.ts`, `tools/map/` and the built map.
