# Proposal

Issue: #116

## Why

The owner wants a postman and a DHL van that drive through the village from time to time and deliver letters and parcels.

## What Changes

- A yellow parcel van drives a round through all streets with houses. Its driver gets out, carries a parcel to the front door, says something and drives on. The parcel stays at the door for three minutes.
- A postman on a yellow bicycle goes the same round the other way and brings letters.
- Both stop for players in their way and complain after a while, go around parked cars, and wait for trains.
- A yellow dot on the mini map and on the village map shows where they are.

### Assumptions (not yet confirmed by the owner)

- The post is out from 7 to 20 o'clock of the village, on every day of the week.
- The player can neither drive the van nor get a parcel of their own.
- The van carries the name DHL, as the owner asked. It is one constant (`BRAND`), in case the game should do without the brand one day.

## Capabilities

### New Capabilities

- `post`: who delivers letters and parcels, when and where, and how they behave towards others on the street.

### Modified Capabilities

None.

## Impact

- **Code**: `frontend/src/map/round.ts` (the way), `deliveries.ts` (lane, stops, timetable), `post.ts` (what happens on the street), `frontend/src/vehicles/delivery.ts` (models), the map scene, fleet, life, trains, mini map and sounds.
- **Protocol and server**: unchanged.
