# Proposal

Issue: #682
Version: minor

## Why

At the Ostring in Unna there is a large supermarket with a car park on its roof. On the map there are only made-up houses in its place. The owner wants the market there, as close to the real one as possible, and wants to go in and buy.

## What Changes

- The fourteen buildings that the map data gave this place become the market: the hall with cars on its roof, the ramp up to it, the petrol station, the red-roofed house at the street, and shelters for trolleys, bicycles, parcels and bottles. Yards, parking bays and a pavement lie around them.
- One can go in. Inside there are fruit and vegetables, a bakery, a press for orange juice, counters for meat and cheese, hot food and sushi, a cooling shelf, shelves, a freezer, drinks, a table for the season, two tills and two at which one pays oneself.
- Nine new kinds of food: bananas, yoghurt, muesli, crisps, gummies, frozen pizza, ice pops, sushi and fresh orange juice. The pizza can be made in a pan at the camp.
- The market is among the places on the map, and its lights follow its opening hours.

### Assumptions (not confirmed by the owner)

- The name "Rivi" was spoken on the phone and may be spelled differently. The sign shows an invented basket and no real logo.
- Plan and roof follow the aerial image. The front and where things stand inside are invented; that the counters, the bakery, the juice press and the self-service tills exist is known from the web pages of the real market.
- The door is always open, and goods from other shops cost the same here.
- One cannot drive up the ramp, and the petrol station is only to look at.

## Capabilities

### New Capabilities

- `town-supermarket`: the supermarket at the Ostring in Unna, from outside and inside.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/market.py` and `tools/map/source/town/market.json`. All houses keep their numbers.
- **Frontend**: `map/market.ts` (outside), `map/marketRoom.ts` (inside), goods, food pictures, lights, places.
- **Backend**: none. New foods come after the old ones, so the numbers of things in hand stay.
