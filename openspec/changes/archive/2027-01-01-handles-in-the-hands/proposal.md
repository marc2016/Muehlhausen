# The handles of the wheelbarrow are in the hands

Issue: #595
Version: patch

## Why

Whoever pushes a wheelbarrow does not hold it: from the side the far handle ends at the face. The wheelbarrow also kept its size when the figures became a fifth smaller (#415), so it looks too large beside them.

## What changes

- Wheelbarrows are a fifth smaller, as the figures are, with what lies in them.
- Their handles are closer together and lower at the grips, and both arms reach to them, for grown-ups and children.
- The pallet jack has a lower handle that is held the same way.
- From behind, and behind somebody who sits in the wheelbarrow, the hands are hidden.

## Impact

`frontend/src/vehicles/`, and `person` in `frontend/src/map/art.ts`, which can leave out the arm from the side. The server does not change.
