# Call vehicles with the phone

Issue: #259

## Why

The owner wants to call vehicles with the phone of the player. The app is shown on the draft of the phone that the owner chose (#256).

## What Changes

- A new app "Rufen" lists an estate car, a small car, a tractor, a tow truck and a helicopter, each with its picture and how long it takes.
- A villager drives the called vehicle to the player along the streets, parks at the side, gets out and leaves it to the player. The phone says how long it still takes, and then leads to it.
- The helicopter flies in and lands on free ground nearby.
- The tow truck brings the car that the player drove last, puts it down and drives on.
- The app also tells when the next bus comes to the nearest stop and leads there.

## Capabilities

### New Capabilities

- `calling-vehicles`: which vehicles can be called and how they come

### Modified Capabilities

- `phone`: the app among the others

## Impact

- New `frontend/src/calls/`; `vehicles/traffic.ts`, `vehicles/roads.ts`, `vehicles/fleet.ts`, `vehicles/buses.ts`, `MapScene.ts` and `style.css` change.
- No change to the server or the saved games. Needs the phone (#256) and the buses (#202).
