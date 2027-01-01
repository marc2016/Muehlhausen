# Design

## Decisions

- **Feed is kept as food.** It gets its number in hand, its place in saved games and its room on trailers from `FOODS`, but is not in `SNACKS`, so nobody can eat it.
- **The player carries the lure.** `Walker.lures` is set while the feed is in hand on foot; deer look at nothing else, so they need not know the devices.
- **Places beside the player.** The doe and the stag stand at the sides and the fawn in front, so that they do not stand in each other.
- **Life keeps animals that are in view.** Homes far out of view were dropped with their animals. Deer that have followed a player would have vanished before their eyes, so a home now stays while one of its animals is near the view.

## Risks

- Deer go around trees by trying a turn at random. Where a street or a fence is in between, they do not arrive.
