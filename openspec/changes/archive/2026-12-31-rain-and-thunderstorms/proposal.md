# Proposal

Issue: #118

## Why

The village only knows snow in winter. The owner wants rain and thunderstorms, and to set the weather in the menu at any time.

## What Changes

- Outside of winter there are clouds, drizzle, rain and thunderstorms now and then, with puddles that stay for a while.
- Admins choose the weather in the admin menu, for good or for a time. It then holds for everybody.
- Rain and thunder are heard, and puddles splash under the feet.

The owner saw pictures of this and chose to have all of it built.

### Assumptions (not yet confirmed by the owner)

- The weather is made up, as the snow is; it does not follow the real weather in Unna.
- By itself it does not rain in winter, and thunderstorms come mostly in summer.
- Nobody walks or drives slower in the rain, and lightning harms nobody.

## Capabilities

### New Capabilities

- `weather`: rain, thunderstorms, puddles and how admins choose the weather.

### Modified Capabilities

- `village-map`: snow also falls when an admin chooses it.

## Impact

- **Frontend**: new `map/weather.ts`, `map/rain.ts` and `admin/weather.ts`; `MapScene.ts`, `map/calendar.ts` and `sound/`.
- **Backend**: `PUT /api/weather`, three columns in the table `setting`, and the weather in the message about the time.
