# Proposal

Issue: #417

## Why

The owner wants a pizza delivery service that players call with the phone. The owner chose a scooter with a warming box, and the house at the Denkmal as the pizzeria.

## What Changes

- The house at the corner of Bruchstraße and Uelzener Dorfstraße is a pizzeria, with a sign, an awning, tables and its scooter. Pizza is sold at the door. It is a place on the map that one can navigate to.
- Under "Dienste" in the app "Rufen" players choose one of three pizzas. The scooter brings it, and it is paid for when it is handed over.
- Pizza goes into the bag and is eaten like other snacks.
- The scooter can be driven like other vehicles.

### Assumptions (not yet confirmed by the owner)

- Margherita costs 5 Taler, Salami and Funghi 6. Delivery costs nothing more.
- One order at a time. The courier waits for 90 seconds.
- The pizzeria has no inside yet, as the owner wants to see pictures of new rooms first.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calling-services`: the pizzeria and its delivery.

## Impact

- **Code**: new `calls/pizza.ts`, `calls/visit.ts` (shared with the sweeper), `map/pizzeria.ts`, `vehicles/scooter.ts`; `panel.ts`, `goods.ts`, `pantry.ts`, `shop.ts`, `MapScene.ts`.
- **Map**: `build_map.py` marks the pizzeria and puts two tables in its garden. The server stays as it is.
