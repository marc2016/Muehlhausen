# Proposal

Issue: #385

## Why

The title screen is silent; the music only starts on the map. The owner wants very quiet music there already.

## What Changes

- The title screen plays the piece of the season and the time of day, at half the volume of the music in the game. On the map it goes on and becomes as loud as before.
- Where the browser allows sound at once, the music starts by itself. Elsewhere it starts with the first tap or key.
- A small button at the top right of the title and the key M turn the music on and off without starting the game.

### Assumptions (not yet confirmed by the owner)

- The pieces of the game, not one of its own for the title.
- Half the volume.
- The button. Without it, whoever is signed in could not hear the music in most browsers, because their first tap already starts the game.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sound`: music on the title screen, a button for it, and a start without a tap where that is allowed.

## Impact

- **Code**: new `frontend/src/title/music.ts`; `sound.ts`, `TitleScene.ts`, `title/village.ts`, `style.css` and `icons.css`. The server stays as it is.
