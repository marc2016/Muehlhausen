# Rare fireworks until late

Issue: #340

## Why

On New Year's Eve rockets rise all day long, and already at 18:00 there are a lot of them. Little is left to look forward to.

## What Changes

- Until 21:00 only about one rocket a minute rises in view.
- From 21:00, 22:00 and 23:00 on there are more each time. The peak at midnight stays.

## Capabilities

### Modified Capabilities

- `village-map`: how many fireworks there are on 31 December

## Impact

`frontend/src/map/calendar.ts` and `frontend/src/todo/chores.ts`.
