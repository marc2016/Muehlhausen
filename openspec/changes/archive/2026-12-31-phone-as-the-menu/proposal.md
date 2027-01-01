# Give the player a mobile phone as the menu

Issue: #256

## Why

The owner wants the player to have a mobile phone that is the menu, with the map, the chat and later friends and vehicles that can be called. Of three drafts the owner chose the one in which everything is on the phone.

## What Changes

- A button above the one of the bag, and the key P, take out a phone. Its first screen shows the apps: map, tasks, chat, photos, tent, sound, options, account and, for admins, notes and the admin menu.
- The phone takes the place of the menu of small screens, on computers it stands in the corner while the game goes on.
- Map, tasks, chat and photos are shown on the screen of the phone. Large screens keep their wide map.
- Up to three quick buttons below the bag open an app at once or take something from the bag. Players choose them in the options. At first there is one, for the tasks.
- The mini map and the bag stay where they are.

## Capabilities

### New Capabilities

- `phone`: the phone, its apps and the quick buttons

### Modified Capabilities

- `small-screens`: the phone instead of the menu
- `to-do-list`: the list is an app, its button a quick button
- `chat`: the chat is an app

## Impact

- `frontend/src/menu/` becomes `frontend/src/phone/`; `todo/panel.ts`, `chat/panel.ts`, `map/village.ts`, `gear/panel.ts` and `style.css` change.
- No change to the server or the saved games. Calling vehicles (#259) and friends (#260) follow as apps.
