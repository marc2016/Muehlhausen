## Context

Walkers and cars need different ways. The centre lines of all named streets are in `world.json` and already form a net for traffic. Footpaths are only in the pictures of the map, not as lines. `map/footway.ts` finds ways for passers-by over some twenty metres.

## Goals / Non-Goals

**Goals:** a way from anywhere to anywhere on the map; no stutter while it is looked for; no additional display on phones.

**Non-Goals:** spoken directions, traffic on the way, a navigation that others see, keeping the goal in the saved game.

## Decisions

- **On foot: a search over a grid of one metre.** It uses the preferences of the passers-by (`dislike`), so it keeps to pavements and paths and crosses streets sensibly. New lines for footpaths in the map data were the alternative, but they would have to be kept in step with fences and bridges; the grid sees what really blocks the player.
- **The search runs in slices of 5 ms per frame.** The longest ways take about a second of computing. A worker was the alternative; it would need a third copy of the map in memory.
- **The search begins at the goal.** A closed garden is exhausted after a few hundred places. Walls then cost far more than any detour instead of being impassable, so there is always a way, and it is cut off at the fence.
- **By car: the net of streets.** The way lies in the right-hand lane like that of the traffic. Narrow paths cost more and blocked ones much more. If the goal is far from the street, the rest is shown for walking. Bicycles and skateboards use the way for walkers, in the air there is only the direction.
- **The existing signpost shows the goal**, before errands, so phones get no further display. The way ends by arriving or with "Beenden" on the large map.
- **Marks on the large map are drawn in screen pixels** on a second canvas. Before they shrank with the map and were hardly visible on phones.
- **Admins confirm teleporting.** A tap now means "choose" for everybody; otherwise admins could not use the navigation.

## Risks / Trade-offs

- [Seven to ten seconds until a very long way on foot appears on a slow phone] → The signpost shows direction and distance at once.
- [A parked car or a new camp stands in the way] → Players walk around it; only whoever is 12 metres (car: 16) off gets a new way.
