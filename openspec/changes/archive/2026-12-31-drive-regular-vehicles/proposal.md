# Proposal

Issue: #145, #207

## Why

Players can stop and borrow the cars of villagers, but not the snow ploughs, the parcel van and the postman's bicycle, which drive by timetable. There are also a few too many cars, and one that is left in the way holds up all others for good.

## What Changes

- Players ask for a snow plough, the parcel van or the postman's bicycle as for any car. The round goes on without it, and it is back on it some time after it was left.
- A plough that a player drives clears and salts the street.
- Five instead of seven cars are on their way by day, two instead of three at night.
- When something stands in the way for a while, a passer-by comes and drives it away.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `traffic`: vehicles with a timetable can be borrowed, jams dissolve.
- `winter-service`: players clear streets themselves.

## Impact

- **Code**: `vehicles/loans.ts`, `map/clearing.ts`, `vehicles/traffic.ts`, `vehicles/fleet.ts`, `map/service.ts`, `map/post.ts`, `map/passers.ts`.
- **Online**: no new messages. The borrowed vehicles have numbers of their own at the end of the list of vehicles.
