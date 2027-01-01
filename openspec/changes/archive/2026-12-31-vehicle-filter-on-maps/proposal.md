# Vehicle filter on the maps

Issue: #201

## Why

The owner wants to see on the map where vehicles are, chosen by kind with a small filter, for instance police, fire engine, all cars or buses, and to jump right to one of them. At first all of them are off.

## What Changes

- The large map has a filter that shows or hides the points of interest and each kind of vehicle on both maps. Vehicles are off at first; the choice is kept in the browser.
- Marks of vehicles move along with them.
- A tap on a vehicle chooses it: "Hinführen" leads there and follows it, and admins get there with "Springen".
- The dots of the post, until now always shown, become a part of the filter.

## Capabilities

### New Capabilities

### Modified Capabilities

- `mini-map`: a filter decides what the maps show
- `post`: the van and the postman are shown on request
- `navigation`: the way follows a goal that moves

## Impact

- `frontend/src/navigation/filter.ts`, `map/village.ts`, `map/minimap.ts`, `navigation/navigation.ts`, `MapScene.ts`, `style.css`. No change to the server.
