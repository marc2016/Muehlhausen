# Design

## Decisions

- **The hut is one more shelf of the shop.** It uses the same list on the phone, with price and Taler, so buying works as it does in the shop. The shelf only opens from the counter of the hut, not in the shop.
- **The ice decides, not the date.** Like the sign on the hut, the sale follows the season of the map, so an admin who sets another season sees the right thing.
- **A food of its own.** The tin of cocoa for cooking stays as it is. `hotCocoa` is the last in the list of food, because messages count the places.
- **A button instead of opening by itself.** Outdoors people walk past the hut on their way to the ice, so the list opens only when asked for.
