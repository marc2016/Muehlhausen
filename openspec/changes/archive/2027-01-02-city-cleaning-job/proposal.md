# Proposal

Issue: #688, #697
Version: minor

## Why

Marc wants the city cleaning (Stadtreinigung) as an occupation, for players and residents, and a small vehicle that cleans the streets of the inner city. Marc has approved the pictures of both vehicles and of the clothes.

## What Changes

- A new orange truck with a cage on its bed. One stands near the start and one in the old town of Unna.
- Whoever drives it is offered jobs: litter, weeds, full bins, graffiti, potholes and loose paving stones, in turn. Each pays 6 Taler on top of what the work itself pays.
- Residents of the city cleaning drive through the villages with such a truck by timetable, pick up litter and scrape weeds from the pavements.
- A narrow sweeper goes round through the old town of Unna by itself and can be borrowed. Another one stands at the market.
- The brushes of any sweeper take along litter and weeds when it drives slowly over them. The narrow one has jobs for that.

Players cannot spray graffiti, only remove it, as Marc said.

Assumed, as Marc did not say it: the pay, the hours from 6 to 20 o'clock every day, that the residents with the truck stay in the villages, and where the vehicles stand.

## Capabilities

### Modified Capabilities

- `craftspeople`: the city cleaning of the villages.
- `vehicle-jobs`: jobs of the city cleaning.
- `street-sweeping`: the narrow sweeper, litter and weeds.

## Impact

- **Code**: `frontend/src/vehicles/cleaner.ts`, `sweeper.ts`, `frontend/src/jobs/cleaning.ts`, `frontend/src/crafts/`, `frontend/src/map/service.ts`, `rounds.ts`, `frontend/src/tidy/tidy.ts`
- **Server**: none
