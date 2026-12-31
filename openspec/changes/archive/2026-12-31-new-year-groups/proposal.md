# Groups light the New Year's fireworks

Issue: #388

## Why

After midnight on New Year the rockets just appear in the sky over the village. Nobody seems to light them. They should rise from the village, lit by groups of people.

## What Changes

- Shortly before midnight groups of villagers come out of their houses and gather beside the streets.
- From midnight on they light rockets that stand in a crate in their middle. All rockets that villagers send up on 1 January come from such groups.
- After two o'clock fewer groups stay outside, and they light a rocket only now and then.
- New Year's Eve stays as it is.

## Capabilities

### Modified Capabilities

- `village-map`: who lights the fireworks on 1 January, and where they rise

## Impact

`frontend/src/map/revellers.ts` (new), `calendar.ts`, `fireworks.ts`, `residents.ts` and `MapScene.ts`. The server is not involved.
