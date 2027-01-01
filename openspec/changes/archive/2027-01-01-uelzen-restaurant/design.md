# Design

- The restaurant is a `Pub` with `greek` set: same plan, own furniture, walls and guests, and neither stairs nor cellar. `pub: 2` in `world.json` marks it, like `shop: 2` marks the bakery.
- `open_taverna` in `build_map.py` measures how far the terrace may reach at each metre of the front, because the pavement runs at a slant. A table is only put down where it fits on the terrace with its chairs.
- The new food is at the end of `FOODS`, because its place there is the number that other players get.
