# Fix bridge walls, cabinets and level crossing gates

Issue: #493
Version: patch

## Why

Notes from the game say that the walls where a stream passes below the Mühlhausener Hellweg look odd, that a cabinet blocks the pavement, that the gates of the level crossings stand wrong, and that the tree and the mine cart on the island at the Bruchstraße are missing.

## What Changes

- The walls of bridges stand right beside the street and reach over both banks. No plant in front hides them.
- Grey cabinets and letterboxes stand behind the pavement instead of on it, in the whole map.
- The gates of all eight level crossings stand clear of the rails, also in the picture, and close the whole street where it runs at an angle.
- A tree and a mine cart stand on the island where the Bruchstraße meets the Heerener Straße, instead of a garden fence.

Two more notes, a bush in the door of the cowshed and one vending machine hiding the other, were already done with #395.

## Capabilities

### Modified Capabilities

- `village-map`: walls of bridges, cabinets and letterboxes, the island
- `trains`: where the gates stand

## Impact

`tools/map/` (`build_map.py`, `loop.py`, `roadside.py`, new `kerbside.py`, `source/`), `frontend/public/map/world.json`, and the picture of the mine cart in `frontend/src/map/houses.ts`.
