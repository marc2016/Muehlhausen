# Proposal

Issue: #466, #467, #468, #469
Version: minor

## Why

The owner asked whether more can be read from the street photos. A second look, and the objects that Mapillary found on them, show details that the game lacks. The owner chose all of them except the street lamps, which stay old-fashioned.

## What Changes

- Pavements of asphalt with a light kerb along the Bruchstraße, Heerener Straße, Uelzener Dorfstraße and Mühlhauser Berg.
- White corners for parking bays, hatched areas, broken lines at side streets and the small roundabout; no line in the middle where there is none.
- Speed limits, warning and priority signs at their real places, three more traffic lights at the crossroads, and wooden poles where they stand.
- Cut hedges, low walls and fences along the photographed gardens, and balconies on six houses.

### Assumptions (not yet confirmed by the owner)

- Most photos in the village are from 2017 and 2018, so a sign or hedge may have changed.
- Streets without photos keep their slabs.
- The places that Mapillary gives are a few metres off; signs stand at the nearest free spot.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: streets, signs and gardens follow the street photos.

## Impact

- **Map**: new `tools/map/markings.py` and `source/markings.json`; more in `source/roadside.json` and `source/fronts.json`; `tarred` and `marks` in `world.json`.
- **Frontend**: `map.ts` and `slabsview.ts` draw pavements and lines, `houses.ts` the signs and balconies.
