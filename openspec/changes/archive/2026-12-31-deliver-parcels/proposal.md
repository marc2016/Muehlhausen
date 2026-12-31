# Proposal

Issue: #239

## Why

Players can borrow the parcel van and the postman's bicycle, but there is nothing to do with them. And a vehicle that was left standing jumps back to its round, instead of being fetched by its driver.

## What Changes

- Whoever drives the parcel van or the postman's bicycle can take on a job: parcels or letters for five houses, one after the other.
- A vehicle with a timetable that was left for five minutes is fetched by its driver, who comes on foot from out of view and drives on.

## Capabilities

### New Capabilities

- `parcel-rounds`: a job with the vehicles of the post.

### Modified Capabilities

- `traffic`: the driver fetches a borrowed vehicle.

## Impact

- **Code**: `jobs/parcels.ts`, `vehicles/loans.ts`, `vehicles/traffic.ts`, `map/life.ts`, `map/post.ts`, `play/goods.ts`.
- **Depends on** the jobs of #240, which bring the button, the way to the next house and the pay.
