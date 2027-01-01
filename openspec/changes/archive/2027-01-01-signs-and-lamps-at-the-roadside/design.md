# Design

## Where signs and lamps stand

`to_the_roadside` replaces `off_the_street` as the last step of the map. It rates a place by how far it is from the best strip beside the street: 0.1 to 0.9 metres behind the pavement, or 0.5 to 2.2 metres beside a street without one. The fence of a garden in between counts as eight more metres. A sign goes to the cheapest free place nearby and stays on its side of the street, as the side says for which traffic it is. Guard rails do not count as fences.

Lamps may go up to 14 metres along the street to find a place beside drives and gates. Place name signs, boards and the signs of closed ways only move if they stand on a street.

If there is no room for the whole width of a sign, its post stands beside the street and its board may hang over the edge.

## Thin posts

Obstacles are squares of one metre. A thing 0.6 metres wide blocked up to four of them, which closed a pavement of 1.9 metres. Posts now block 0.8 by 0.9 metres around their foot. That is as small as possible while people who look for their way every 0.8 metres still notice them. The player also checks the middle of the body, and vehicles check their edge every 0.8 metres instead of every metre.

## Pictures

The signs are drawn pixel by pixel from shapes and small pictures, and have letters of their own. So they look the same in every browser. Before, small text came from the browser's font and lost parts of its letters.

## Alternatives

- _Wider pavements_: they would move fences, hedges, gardens and drives all over the map, and a lamp in the middle would still be in the way.

## Finer pixels

The signs of home zones, road works, zebra crossings, children and walkers have pixels of a quarter of a unit
(`frontend/src/map/finesigns.ts`). Their pictures have a texture of their own that is always
smoothed, as such a pixel is often not whole on the screen.
