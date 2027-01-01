# Show the industrial estate in more detail

Issue: #433

## Why

The industrial estate south of the village consisted of grey boxes on lawn. Most halls had the
front of a barn or of a dwelling, and nothing showed that people work there.

## What Changes

- The halls are drawn as in the aerial images: with offices, gates, docks for lorries, signs,
  and roofs with skylights, solar panels and ventilation.
- The municipal works get their round tower, and the logistics centre its full size.
- Yards, car parks with marked bays, slab paths, fences and hedges lie where they are in
  reality. Lorries, trailers, containers, pallets and much more stand in the yards.
- A building deeper than 50 metres no longer vanishes while its southern end is out of view.

## Impact

- Specification: `village-map`
- Code: `tools/map/estate.py`, `tools/map/source/estate.json`, `tools/map/build_map.py`,
  `frontend/src/map/halls.ts`, `frontend/src/map/yards.ts`, `frontend/src/map/map.ts`
- The offices there can no longer be entered as if they were homes.
