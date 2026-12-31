# All menus on the phone

Issue: #331

## Why

The phone is the menu of the game, but notes, the admin menu, the tents, the figure and the choices for cooking, brewing, planting, loading and shopping still opened windows of their own. At a computer, buttons for the sound, the chat, notes and the admin menu stood beside the map as well. The owner wants all menus on the phone.

## What Changes

- Every menu and every choice is shown on the screen of the phone.
- The buttons for sound, chat, notes and the admin menu at computers go away. Their keys stay, and the apps show them.
- The figure gets an app. The photo album, the figure and the saved game leave the bag; an old code is loaded in the account.
- Outside stay what is needed while playing: the mini map, the bag, the quick buttons, the controls and the questions of villagers. The large map of big screens and the admin area keep their wide windows, as the owner asked for before.

## Capabilities

### Modified Capabilities

- `phone`, `admin-notes`, `sound`, `devices`, `village-shop`, `avatars`, `saved-games`

## Impact

Only the frontend: `phone/`, `camp/panel.ts`, `play/`, `notes/`, `admin/`, `chat/`, `sound/`, `avatar/`, `gear/`, the style sheet and the browser tests.
