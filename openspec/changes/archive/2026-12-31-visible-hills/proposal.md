# Visible hills

Issue: #68

## Why

The map holds real heights from 70 to 117 metres, but a player hardly sees that the village lies between hills.

## What Changes

- Banks on the slopes are deeper, with faces of pale stone in places, and also cross steep fields.
- The ground is bright at the upper edge of a bank and dark at its foot, slopes have more light and shade, and high meadows are paler than low ones.
- The mini map shows the slopes in light and shade.
- A board with name and height, a cairn and a bench stand on the Mühlhauser Berg.

## Capabilities

### Modified Capabilities

- `village-map`: the look of heights, the lookout

## Impact

`frontend/src/map/`, `tools/map/build_map.py` and its tests, `frontend/public/map/world.json`.
