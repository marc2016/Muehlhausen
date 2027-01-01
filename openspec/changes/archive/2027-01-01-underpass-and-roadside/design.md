# Design

## Decisions

- **Given along the street.** Rails and poles are listed by street, side and distance from the edge, so they follow the street when the map data changes. The build stops if the street has a gap.
- **Only where there is room.** A spot that a tree, path, house or fence already takes is left out. Nothing that is already there moves.
- **A railing of its own kind.** `handrail` belongs to the bridges over the stream, where rails come in pairs.
- **Signs go through `signs.py`.** So a yellow sign never hangs over the street.
- **The sign for priority follows the traffic light**, which only stands at narrow underpasses.
