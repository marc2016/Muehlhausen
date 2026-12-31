# Proposal

Issue: #276

## Why

A large lake comes next to Mühlhausen (#277). The owner wants to go out on it in pedal boats, motorboats and other boats, and to tow boats there on boat trailers.

## What Changes

- Six kinds of boats: pedal boat, swan pedal boat, motorboat, rowing boat, sailing boat and rubber dinghy. The owner saw pictures of all and chose to have them all.
- Boats float on open water only and stay clear of the shore, the jetty and each other. They leave a wake.
- A second player can ride along in every boat, as in cars.
- A small and a large boat trailer. Every car that pulls other trailers pulls the small one; off-roaders, pickups and tractors also pull the large one.
- From a trailer at the shore a boat is launched, and a boat at the trailer is pulled up again: from the car, from the boat or on foot.
- In winter the lake is frozen. Boats then stand on land under a cover.
- The maps can show boats.

### Assumptions (not yet confirmed by the owner)

- Launching works wherever a trailer gets close enough to open water, not only at the ramp.
- Sailing is faster in rain and storm, since the game has no other wind.
- Whoever wants to get out far from the shore is told to go to the shore or the jetty; nobody swims.
- A boat whose player disappears from it, for example by teleporting, is back at its place.

## Capabilities

### New Capabilities

- `boats`: the boats, where they float, how they are launched and what happens to them in winter.

### Modified Capabilities

- `vehicles`: boat trailers.
- `multiplayer`: others see boats and boat trailers.
- `mini-map`: boats as one more kind that the maps can show.

## Impact

- **Frontend**: new `vehicles/boats.ts`, `vehicles/boattrailer.ts`, `vehicles/harbour.ts` and `vehicles/wake.ts`; additions to the fleet and to loading trailers from the open trailers (#272).
- **Backend**: none. Boats are vehicles and boat trailers are decks for the messages.
- Needs the lake of #277 for its jetty and ramp.
