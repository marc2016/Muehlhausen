# Proposal

Issue: #470

## Why

The owner wants taxis that can be called, and wants to be driven around in taxis and buses. At such a vehicle there are two buttons, one to drive it and one to ride along.

## What Changes

- There are taxis in the village: estate cars and minibuses in light ivory with a yellow sign, as the owner chose from pictures. They wait at the station and in the Heerener Straße.
- Under "Dienste" in the app "Rufen" players call a taxi, which comes to them along the streets.
- Beside a taxi, and beside a bus of the line, two buttons are offered: "Fahren" and "Mitfahren".
- Whoever rides along in a taxi chooses first: a goal on the map, or just driving around. At the goal the taxi stops and stays there; the player gets out on their own. Driving around goes along random streets, and the player gets out wherever they like.
- Whoever rides along in a bus chooses a stop, where they get out on their own accord without doing anything so that the bus can go on, or just rides along and gets out at any stop.

### Assumptions (not yet confirmed by the owner)

- A taxi costs 2 Taler and 1 more for each 400 metres, paid when getting out. Whoever has less pays what they have. The bus is free.
- A taxi that waits drives on once the player has gone away, or after five minutes.
- Others see the player at the wheel of the vehicle in which they are driven, because each game has villagers of its own.

## Capabilities

### New Capabilities

- `riding-along`: being driven around by villagers.

### Modified Capabilities

- `calling-services`: calling a taxi.

## Impact

- **Code**: new `rides/` (the way, the ride, the choices) and `vehicles/taxi.ts`; `fleet.ts`, `traffic.ts`, `buses.ts`, `village.ts`, `panel.ts`, `MapScene.ts`.
- **Server**: stays as it is.
