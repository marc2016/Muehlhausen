# Proposal

Issue: #437

## Why

The farm machines leave traces, but their work leads to nothing: nothing grows, the harvest goes nowhere, and all traces are gone when the game ends. Marc saw pictures of eight ideas for farming and chose all of them, the fields first. This change is part A; animals (#438) and vegetable patches (#439) follow.

## What Changes

- What is sown grows in real time and is ripe after three days, in every season and also while nobody plays.
- The server keeps the soil of the fields, so that all players see the same and find it again.
- Combine harvester, forage harvester and beet harvester collect what they reap and fill a tipper beside them, standing or pulled by another player.
- Loader wagons collect grass, and flat trailers pick up bales.
- Full trailers are unloaded at one of six farms for Taler.
- Tractors and harvesters offer jobs: plough, sow, mow, reap and fetch bales.

### Assumptions (not yet confirmed by the owner)

- What grows follows from the field: wheat, maize or beets.
- Growing crops cannot be ploughed under, so that nobody destroys the work of others.
- One Taler for each tenth of a load that a harvester hands over, and one for each tenth that is delivered.
- Unused furrows and stubble go back to the normal field after three days, a ripe crop after two weeks.
- Loads in machines and trailers are kept until the server restarts.
- Mown grass, straw and bales stay as they were: they last until the game ends.

## Capabilities

### New Capabilities

- `harvest`: collecting, handing over and delivering what the machines reap.

### Modified Capabilities

- `fields`: growth, and soil that is kept.
- `vehicle-jobs`: jobs for tractors and harvesters.

## Impact

- **Code**: `farm/fields.ts`, `farm/plots.ts`, `farm/soil.ts`, `farm/harvest.ts`, `jobs/farming.ts`, `vehicles/trailer.ts`, `navigation/places.ts`, `MapScene.ts`.
- **Server**: `Plots.java`, `Loads.java`, the table `plot`, and two more messages in each direction.
