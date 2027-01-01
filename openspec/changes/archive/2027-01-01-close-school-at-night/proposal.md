# Proposal

Issue: #589
Version: patch

## Why

In the evening the windows of the Osterfeldschule are lit and one can walk in, although nobody is there.

## What Changes

- Outside its opening times, 7:45 to 16:00 on school days, the school is dark and its door is locked. Whoever walks against the door reads when it is open.
- Whoever is inside when it closes is seen out.

### Assumptions (not confirmed by the owner)

- He asked for the evening. Weekends, public holidays and school holidays are the same, because nobody is there then either.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `school`: the school can only be entered when it is open.

## Impact

- **Frontend**: `school/times.ts`, `map.ts`, the painter and its worker, `MapScene`, `HouseScene`. The map data stay as they are.
- **Backend**: none.
