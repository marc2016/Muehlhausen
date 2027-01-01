# Proposal

Issue: #604
Version: minor

## Why

In the dark the windows of every house stay lit until the morning, although the residents go to bed. The owner wants the lights to follow what people do.

## What Changes

- In the evening the windows of a home go dark one after another until the household is in bed, between about 21:45 and 23:45, and later before free days. On New Year's Eve everybody stays up.
- At night only a few windows in the village are lit, each for half an hour. From about 5:30, and from about 7:00 on free days, the lights come on again, in every home at another time.
- The residents of a home sleep exactly while it is dark.
- Shops, the kindergarten, the parish hall, the clubhouse, the changing rooms, the barn for machines and the halls of the industrial estate are lit while somebody is there. The pub keeps one light on when it has no guests, because it never closes.
- The glow in front of a window goes with its light.

### Assumptions (not confirmed by the owner)

- All times of day above, and the opening times of the shops. The shops can still be entered at any time.
- The station, the fire station and the rest areas are lit all night, and some halls work through the night.
- Christmas lights stay on all night, and the title screen stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `day-and-night`: windows follow the time.
- `house-interiors`: every household has its own bedtime.

## Impact

- **Frontend**: new `map/lights.ts` and `map/bedtime.ts`; `map.ts`, `houses.ts`, `halls.ts`, `households.ts`, the painter and its worker, `MapScene`. The map data stay as they are.
- **Backend**: none.
