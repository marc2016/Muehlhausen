# Proposal

Issue: #476
Version: minor

## Why

Marc wants to ride along in a horse-drawn carriage, not only to drive one. Then it may take tracks through the fields, but not the town or the B1. Whoever drives it can go anywhere.

## What Changes

- Beside a carriage the player chooses between "Fahren" and "Mitfahren", as with taxis and buses.
- A coachman with a top hat drives to a goal chosen on the map, or around. The player sits on the bench of the open carriage, or beside the coachman.
- The carriage takes the streets of the villages and the tracks through the fields. It only crosses the B1 and stays out of the industrial estate.
- The map knows the field tracks without a name.

### Assumptions (not yet confirmed by the owner)

- "The town" is the industrial estate and the halls of Unna-Ost for now, as the rest of Unna is not on the map. The streets of the villages are allowed.
- A ride costs as much as in a taxi.
- Carriages wait where they stand; they cannot be called by phone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `riding-along`: carriages with a coachman.

## Impact

- **Code**: `rides/coach.ts` (new), `rides/rides.ts`, `rides/way.ts`, `vehicles/traffic.ts`, `vehicles/carriage.ts`, `MapScene.ts`.
- **Map**: `fieldWays` in `world.json`; nothing else of it changes.
- **Places**: the carriages stand a little further on or are turned, so that a coachman gets out.
- **Messages**: none are new.
