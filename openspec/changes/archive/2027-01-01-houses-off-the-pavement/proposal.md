# Proposal

Issue: #540
Version: patch

## Why

The owner found a house in the Heerener Straße with its corner on the pavement. Houses stand on whole metres and only kept the middle of each square metre off the pavement, so at streets that run at a slant a corner could reach over its edge. That was so at about 40 houses.

## What Changes

- No house reaches over a pavement any more, neither in Mühlhausen nor in Uelzen. Houses step back by up to three metres, keep their numbers, and only where there is no room they get a little smaller.
- The eaves that reach over the walls at the sides stay off the pavement too, as far as the houses can step back.
- Hedges, walls and fences seen on street photos take the place of made-up garden fences, also where such a fence would have kept them away.
- Craftspeople who were called also mend what lies further from the street than the player would carry the tools. Before, they gave up there; the moved houses brought this to light.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: houses leave the pavement free.

## Impact

- **Map**: `build_map.py` and `roadside.py`, two positions in `source/west/village.json`, and the map built from them. Gardens, paths and fences around the moved houses change with them.
- **Frontend**: a stand of the Christmas feast moves by half a metre, and `repairs.ts` asks for the van only from the player.
