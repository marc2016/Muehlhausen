# Proposal

Issue: #523
Version: minor

## Why

The owner wants to buy feed that lures deer, so that they come to whoever holds it and can be fed and petted. So far deer run away, and only the fawn comes to somebody who stands still for a while.

## What Changes

- The camping shelf of the shop sells "Wildfutter" for one Taler a portion. It is taken in hand from the bag.
- Does, stags and fawns within 45 metres come to a player who holds it, also while the player walks, and follow them off their meadow as far as streets and fences let them.
- With the button for devices the player feeds them one after the other. Each one eats a portion, shows a heart and is hungry again after a minute. Afterwards the family trusts the player for a minute.
- The meadows of the two families are places on the maps, "Rehwiese West" and "Rehwiese Ost".

### Assumptions (not yet confirmed by the owner)

- The price, the distance, the times and the shelf.
- The two places on the maps, because the meadows are hard to find otherwise.
- Only deer like the feed. Every player sees deer of their own, as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `animals`: deer come to feed and eat it.
- `village-shop`: the shop sells feed.
- `navigation`: the meadows of the deer are places.

## Impact

- **Frontend**: `animals.ts`, `life.ts`, `gear.ts`, `pantry.ts`, `goods.ts`, `places.ts`.
- **Backend**: none.
