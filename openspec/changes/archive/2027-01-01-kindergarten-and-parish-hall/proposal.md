# Proposal

Issue: #561
Version: minor

## Why

South of the Osterfeldschule stood three grey halls without a fence. OpenStreetMap knows the place as a kindergarten, and the owner wants one: fenced in, with things to play on outside. The parish hall beside it looked like any house and should get a look of its own.

## What Changes

- The three buildings become one low, colourful kindergarten with the plan, the flat roofs and the solar panels of the aerial image, with pictures on the walls and its name on the roof.
- A fence of coloured crayons goes all around its garden. One gate between two large crayons leads to the street.
- In the garden stand a wooden ship, a sandpit, a willow hut, swings, a slide, a climbing tower, a kitchen for mud, beds, a shed and a track for trikes. The swings, the slide and the tower can be used as on the other playgrounds.
- On weekdays children and two minders are in the garden, from 9:30 to 11:30 and from 14:30 to 16:00, unless it rains.
- The parish hall gets its long dark roof with slate gables and a hipped end, a round window with a morning star, a porch of glass, a paved forecourt, a board with news, and benches and tables on the lawn. Its car park gets marked bays. Its rooms stay as they are.
- The kindergarten is a place to be led to.

### Assumptions (not confirmed by the owner)

- Fronts, fence, hours and most of the equipment are invented. The aerial image shows slides, a sandpit and a small shed.
- The kindergarten cannot be entered yet.

## Capabilities

### New Capabilities

- `kindergarten`: the kindergarten, its garden and the children in it.
- `parish-hall`: how the parish hall and what is around it look.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/kindergarten.py` and `source/kindergarten.json`, applied last, so that nothing else moves.
- **Frontend**: `frontend/src/map/kindergarten.ts`, `parish.ts` and `school/kita.ts`, with small hooks in `map.ts`, `houses.ts`, `yards.ts` and `MapScene`.
- **Backend**: none.
