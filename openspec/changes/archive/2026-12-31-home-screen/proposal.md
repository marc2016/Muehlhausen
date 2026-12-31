# Open the game from the home screen on the whole screen

Issue: #159, #164

## Why

On a phone the bars of the browser take a good part of the screen, most of all sideways. A game on the home screen can have all of it, with its own icon and name. The sign-in window also has to be fully visible there; since a merge it sits half its height too high, everywhere.

## What Changes

- A web app manifest with name, colours, icons (192, 512 and maskable) and a display mode without bars, and the tags that iPhones need for the same.
- Opened from the home screen, the picture fills the whole screen, while displays, controller, windows and the texts of the title keep clear of the notch, the round corners and the home indicator.
- In a browser nothing changes.
- The sign-in window stands below the logo again (#164).

## Capabilities

### Modified Capabilities

- `platform-runtime`: icons, the home screen, the sign-in window
- `small-screens`: distance to notch and home indicator

## Impact

`frontend/index.html`, `frontend/public/`, `frontend/src/style.css`, `screen.ts`, `TitleScene.ts`, `title/plan.ts`, `frontend/nginx/`, `scripts/smoke-test.sh`. No service worker: playing without a connection is not part of this.
