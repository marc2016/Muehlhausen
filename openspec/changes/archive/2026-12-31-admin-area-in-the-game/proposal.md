# Open the admin area inside the game

Issue: #306

## Why

"Admin-Bereich" in the account menu opened a tab of its own. The owner wants to open the large admin menu in the game, too.

## What Changes

- The admin area opens over the running game and is closed again with a button, Escape or its own links to the game.
- It is reached from the account on the phone and from the top of the admin menu of the game.
- A button still opens it in a tab of its own.

## Capabilities

### Modified Capabilities

- `admin-area`: it can be opened inside the game

## Impact

- New `frontend/src/admin/area.ts`; `account/panel.ts`, `MapScene.ts` and `style.css` change. No change to the server or to the admin area itself.
