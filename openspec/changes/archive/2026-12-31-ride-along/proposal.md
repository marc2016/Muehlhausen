# Proposal

Issue: #247

## Why

A vehicle is closed to everybody else while a player drives it. Two players who are together want to go together.

## What Changes

- A player on foot can get in beside another player who drives, and rides along until one of the two gets out.
- Everybody sees both of them in the vehicle, each in their own clothes.
- The messages between game and server also say with which player somebody rides.

### Assumptions (chosen without asking, easy to change)

- Nobody has to ask the driver. One player can ride along in each vehicle.
- Vehicles with only one seat take nobody: bicycles, skateboards, go-karts and telehandlers.
- When the driver gets out, the player beside them gets out too, on the other side.
- A driver who does not stop cannot keep anybody: after three seconds they get out all the same, but not in the air.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: riding along with another player.

## Impact

- **Code**: `Village.java`, `online/`, `vehicles/fleet.ts`, `vehicles/companion.ts` and `MapScene.ts`.
- **Compatibility**: games without this change show whoever rides along on foot at the place of the vehicle.
