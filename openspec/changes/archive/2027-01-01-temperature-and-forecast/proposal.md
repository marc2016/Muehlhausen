# Proposal

Issue: #408

## Why

The owner wants to see the temperature and the weather at the top left of the game, and a weather app with a forecast on the phone of the player.

## What Changes

- The sign at the top left shows a picture of the weather and the temperature, on large screens also the name of the weather.
- The phone gets the app "Wetter" with the weather now, the next change, the next hours and the next days.
- The village gets a temperature that fits season, time of day and weather.

### Assumptions (not yet confirmed by the owner)

- It is the weather of the game and not the real weather of Unna.
- The temperature has no effect on the game.
- The switch that hides the place and the time on small screens also hides the weather.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `weather`: temperature, its display and the forecast.
- `phone`: the app.
- `small-screens`: the sign shows the weather, too.

## Impact

- **Code**: new folder `frontend/src/forecast/`; `calendar.ts`, `hud.ts`, `admin/weather.ts`, `MapScene.ts` and `style.css`. The server stays as it is.
