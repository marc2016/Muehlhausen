# Proposal

Issue: #593
Version: minor

## Why

The owner wants no outdoor furniture standing around in winter: it should be put together. So far tables with open parasols, loungers and beach chairs stand there in snow as in summer.

## What Changes

- From December to the end of February, with snow and without, garden tables stand folded with their chairs stacked and the parasol closed, some below a sheet. Loungers lie on each other, garden benches, canopy swings and barbecues have a hood, and the cloth of hammocks is taken in.
- In front of the pub the benches lie on the folded tables. The restaurant puts its chairs on its tables and closes the parasols. The tables of the pizzeria are covered.
- The beach chairs of the lake stand together beside the hut, covered.
- Where something takes less room than in summer, one can walk there.

### Assumptions (not yet confirmed by the owner)

- Winter is the whole season, not only the days with snow.
- Public benches to sit on, the fixed tables at the motorway and the seats at winter fires stay. So do the tables of feasts.

## Capabilities

### Modified Capabilities

- `village-map`: outdoor furniture is put away in winter.

## Impact

- **Code**: new `frontend/src/map/stowed.ts` with the pictures, used in `map.ts` and `winterDecor.ts`. Map data and server stay as they are.
