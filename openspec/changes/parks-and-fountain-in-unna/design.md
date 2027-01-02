# Design

## Decisions

- **Parks are drawn by hand, after the planting.** `parks.json` lists ways, places, beds and things in metres of the map. `parks.py` swaps the ways only after everything else has been planted, so nothing outside the parks moves.
- **Beds are data, flowers are not.** `world.json` only gets lines with a width under `beds`. What grows there comes from the same code as in the gardens, so it follows the seasons.
- **The fountain moves like the springs.** It has eight pictures that are drawn once and shown in turn, and only one of them from afar.
- **A bench to the east is the mirrored one to the west.** Who sits there is drawn from the other side; server and saved games know nothing of it, as before.
