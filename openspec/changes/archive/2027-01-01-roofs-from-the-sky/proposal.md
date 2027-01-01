# Proposal

Issue: #458

## Why

Most houses are not on any street photo. New aerial images with 20 centimetres a pixel show their roofs clearly, and they reach further east than the older ones. The owner chose this as the last of six changes after the photos.

## What Changes

- 684 roofs were compared with the new images by eye.
- About 60 houses get another colour: some were read wrongly, and those in the east had a colour by chance.
- 28 more roofs carry solar panels, most of them in the industrial estate and along the residential streets.

### Assumptions (not yet confirmed by the owner)

- Panels that can hardly be told from roof windows are left out.
- The year of the aerial images is not known.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: roofs follow the aerial images.

## Impact

- **Map**: `tools/map/source/aerial_by_eye.json` gets `roofs`, which count before the colours in `aerial.json`.
