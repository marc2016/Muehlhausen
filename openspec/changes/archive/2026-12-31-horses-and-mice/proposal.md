# Proposal

Issue: #87

## Why

The owner wants horses on a pasture and friendly mice in the village, but no rats.

## What Changes

- On some of the pastures horses stand instead of cows. They come to a player who is near, and can be petted.
- Mice live at barns and at some houses. They scurry away from someone who walks up to them, come to someone who stands still, and can be petted.
- Both have a voice.

### Assumptions (not yet confirmed by the owner)

- Horses cannot be ridden.
- Cats and mice leave each other alone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `animals`: adds horses and mice.

## Impact

- **Code**: `frontend/src/map/` (animals and their pictures) and `frontend/src/sound/` (their voices).
