# Proposal

Issue: #557
Version: minor

## Why

The sports ground lay open in the grass, and the buildings beside it were ordinary houses. The owner marked on the village map where its fence runs, which building holds the changing rooms and which ones are the clubhouse, with a small kiosk and a place to buy tickets.

## What Changes

- A fence of steel runs around both pitches, from corner to corner as marked. Its only way in is the gateway beside the clubhouse.
- The long building holds the changing rooms: two cabins, a corridor and showers. One enters them through a porch at its left side, which lies inside the fence. The door to the street is gone.
- The two houses are the clubhouse. It has a room for the club with a bar and cups, and above it a room for the young ones and an office. Beside it stands a kiosk with sausages, chips, sweets and drinks.
- At the gateway, outside the fence, a booth sells tickets.
- Between them lies a paved yard with tables. Floodlights and dugouts stand beside the pitch.

### Assumptions (not confirmed by the owner)

- The gateway is where the aerial image shows one; the owner did not mark it.
- It is always open, also without a ticket. Tickets are counted in the saved game and have no use yet.
- Fronts, rooms, sellers and prices are invented. The name of the real club does not appear.

## Capabilities

### New Capabilities

- `sports-ground`: the sports ground with its fence, changing rooms, clubhouse, kiosk and tickets.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/sports.py` and `source/sports.json`, applied last, so that no building changes its number. At the feasts of the fire station the fire, the bouncy castle and one table make room for the fence.
- **Frontend**: `frontend/src/map/sports.ts`, new rooms in `rooms.ts` and `interior.ts`, two shelves and the ticket in `play/goods.ts`.
- **Backend**: none.
