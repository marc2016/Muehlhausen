# Proposal

Issue: #279

## Why

Streets and paths simply end at the rim of the map. The owner wants a reason for it: a building site towards Unna, and building sites, police road blocks and fallen trees with somebody who explains it at the other ways that lead nowhere yet.

## What Changes

- The Werler Straße towards Unna ends at a large building site with a board, machines and workers.
- Every other street, track and path that leaves the map ends at a building site, a police road block, a fallen tree or plain boards. The map builder finds them by itself, so a larger map needs no list.
- Workers, police officers and foresters stand there, turn to the player and say why it does not go on.
- Cars, buses, passers-by and the winter service no longer leave through these streets.

### Assumptions (not yet confirmed by the owner)

- Which kind of closure stands at which street; the owner only named the one towards Unna.
- One can walk around a closure across the fields up to the rim of the map; only the way itself is closed.
- The site towards Lünern belongs to #277, not to this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: ways that leave the map are closed, and somebody tells why.
- `traffic`: villagers stay on this side of closed places.

## Impact

- **Map builder**: new `tools/map/closures.py`, the last step of `build_map.py`; `world.json` gets `closures`, `works` and `guards`.
- **Frontend**: new `map/works.ts`, `map/guards.ts`, `map/closures.ts` and `vehicles/digger.ts`; `map.ts`, `houses.ts`, `art.ts`, `animals.ts`, `passers.ts` and `rounds.ts`. The server stays as it is.
