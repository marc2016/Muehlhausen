# Warn of rain, snow and thunderstorms

Issue: #424

## Why

The draft of the notifications that the owner chose tells of a thunderstorm some minutes ahead, so that players can look for shelter or take out the umbrella.

## What Changes

- Ten real minutes before rain, snow or a thunderstorm begins, a notification says so. A drizzle is not told.
- Players switch it in the options like the other topics.

## Capabilities

### Modified Capabilities

- `phone`: the weather is one more topic of the notifications

## Impact

- `frontend/src/forecast/warning.ts`, `forecast/panel.ts` and `phone/news.ts`
