# Proposal

Issue: #29

## Why

Players see each other only on foot. Somebody who drives a tractor slides over the street without it.

## What Changes

- The messages between game and server also say which vehicle a player drives, its direction, and the trailer behind it.
- Others see that vehicle move, with its driver in their own clothes. Nobody else can get in meanwhile.
- A vehicle stays where its driver left it, for everybody who was there.

### Assumptions (chosen without asking, easy to change)

- Vehicles of other players are no obstacle, so that nobody is pushed away or blocked.
- Jumps on the skateboard are not shown to others.
- Whoever joins later sees vehicles that nobody drives at their first place: the server does not remember them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: vehicles of other players.

## Impact

- **Code**: `Village.java`, `online/`, `vehicles/fleet.ts`, `vehicles/rider.ts` and `MapScene.ts`.
- **Compatibility**: games without this change go on working with the new server, and the other way round.
