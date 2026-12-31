# Proposal

Issue: #128

## Why

The owner wants to get into cars that are driving, which stop for whoever stands on the street or blows a whistle. Nobody is thrown out: the player asks, and the driver gets out. So far no car drives by itself.

## What Changes

- Villagers drive cars, and now and then a tractor, through the streets near the player: on the right, around parked vehicles, stopping at red lights, at the railway and for each other.
- They stop for people and animals on the street, and wait as long as a player stands there.
- At a driving car the player can get in as at a parked one. The player asks, the driver agrees, gets out and walks on, and the player gets in.
- A whistle in the bag stops all traffic nearby for a moment, the vehicles of the post too.
- Three vehicles near the start stand half on the pavement, so that two cars can pass.

## Capabilities

### New Capabilities

- `traffic`: cars that villagers drive and that the player can have.

### Modified Capabilities

- `devices`: the whistle.

## Impact

- **Code**: `frontend/src/vehicles/traffic.ts` and `roads.ts` are new; `fleet.ts`, `parked.ts`, `life.ts`, `passers.ts`, `post.ts`, `gear/` and `MapScene.ts` use them.
- **Server**: unchanged. The cars are 24 more vehicles at the end of the common list.
- Not included: getting into the vehicles of the post, which are no vehicles of the fleet.
