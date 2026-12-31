# Proposal

Issue: #112

## Why

On phones the displays, buttons and the controller cover up to 60 % of the picture; on an iPhone SE held upright the player is hidden behind them. The owner chose the proposal "Aufgeräumt" out of three.

## What Changes

- On small and touch screens only the street with the time, a small mini map, the way to the next errand, the controller and one menu button stay on the screen.
- The menu leads to the map, the bag, the sound, the account, the notes and the admin menu, and shows and hides displays.
- Buttons of the controller that do nothing are not shown, and the zoom buttons give way to two fingers.
- Questions, messages, help and the debug display get places where they do not cover the player.
- Help disappears by itself after a while, on all screens.

## Capabilities

### New Capabilities

- `small-screens`: what phones show all the time, and the menu with the rest.

### Modified Capabilities

- `touch-controls`, `map-view`, `mini-map`, `day-and-night`: what they say about buttons and displays on phones.

## Impact

- **Code**: `frontend/src/menu/` is new; `hud.ts`, `style.css` and the panels of bag, sound, notes and admin put their entries into the menu.
