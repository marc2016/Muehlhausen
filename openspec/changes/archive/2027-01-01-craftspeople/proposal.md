# Proposal

Issue: #419

## Why

The owner wants craftspeople in the village and chose all nine ideas that were shown as pictures. This change covers the first eight: people who work in the village. Repairs as jobs for players are the ninth idea and follow in #431.

## What Changes

- Four orange vans go round through the village. Roofer, chimney sweep, painter, joiner, gardener, electrician and plumber get out and work at houses, in gardens and on the street.
- Houses keep the colour that the painter gives them.
- Some street lamps flicker until they are repaired. Pipes burst and are mended.
- Whoever greets a chimney sweep has luck with fishing for the rest of the day.
- The maps can show the vans; the filter has an entry for them.

### Assumptions (not yet confirmed by the owner)

- Working days 7 to 17 o'clock, Saturdays until 13 o'clock; the emergency service for lamps and pipes comes every day from 6 to 22 o'clock.
- One job lasts a bit more than three minutes. Each house on the painter's list gets a new colour every few hours.
- Luck means: fish bite in half the time, and there is no boot on the hook.
- Players can borrow the vans like the parcel van.

## Capabilities

### New Capabilities

- `craftspeople`: who repairs things in the village, when and where, and what is seen of it.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/crafts/`; `post.ts` and `deliveries.ts` (timetables for more than the post), `map.ts` and the painter (colours of houses, broken lamps), `gear.ts` (luck), map scene, maps, sounds, `parked.ts` (vans that can be lent).
- **Protocol and server**: unchanged.
