# Proposal

Issue: #454, #455

## Why

The fronts of the houses were invented. Street photos show what the houses in the centre and along the through roads look like. The owner chose this as the second and third of six changes after the street photos, and asked that no house disappears because a photo is old.

## What Changes

- The centre at Bruchstraße follows the photos: brick below and timber framing above on the corner, a light villa with a red hipped roof, white houses opposite, and a wooden shelter with a notice board at the bus stop.
- About 85 houses along Bruchstraße, Heerener Straße, Uelzener Dorfstraße and Werler Straße get their real walls, roofs and storeys.
- New materials: slate, upright boards, red timber framing and light grey clinker, for the whole front, above the ground floor or in the gable.

### Assumptions (not yet confirmed by the owner)

- Most photos in the village are from 2017 and 2018. Where they differ from the newer aerial image, the aerial image counts.
- The new house at Heerener Straße (775,639) is only on the aerial image; its white walls are a guess.
- A house shows its southern side in the game; the material seen from the street is used there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: houses along the photographed streets have their real look.

## Impact

- **Map**: new `tools/map/source/fronts.json`, applied in `build_map.py` after everything else is placed.
- **Frontend**: `houses.ts` draws the new materials, the shelter and the board.
