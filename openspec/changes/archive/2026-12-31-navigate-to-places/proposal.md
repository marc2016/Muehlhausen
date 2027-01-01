# Navigate to places

Issue: #187

## Why

The village has grown to a map of 1.4 by 2.6 kilometres. Players do not know what there is to see or how to get there. The owner wants points of interest on the map, and a navigation system that leads to one of them or to any spot, with the way shown lightly on the street for walking and driving.

## What Changes

- Both maps mark the points of interest of the village with a sign: shop, fire station, sports grounds, bus stops, farms, hill and others, all taken from the map data.
- On the large map players choose a point of interest from a list or by tapping it, or tap any other spot, and are led there.
- Light arrows on the ground show the way: on pavements and paths for walkers, along the right-hand lane for drivers.
- The signpost shows the name and the distance along the way; the maps show the way as a line.
- **BREAKING** for admins: a tap on the large map no longer teleports at once. It chooses the place, and the button "Springen" takes them there.

## Capabilities

### New Capabilities

- `navigation`: leading players to a place on foot, by vehicle and in the air

### Modified Capabilities

- `mini-map`: the maps mark points of interest and the way
- `teleport`: admins confirm the chosen place with a button

## Impact

- New code in `frontend/src/navigation/`; changes in `map/minimap.ts`, `map/village.ts`, `map/hud.ts`, `play/play.ts`, `MapScene.ts` and `style.css`.
- No change to the server, the saved games or the map data.
