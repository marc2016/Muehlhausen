# Design

The patch is one place on the map, but what grows there comes from the saved game, so everybody sees their own. Other players are seen beside it, their plants are not.

A row keeps when it was sown and the days on which it was watered. How far it has grown follows from the number of those days that are over, so nothing has to run while nobody plays. A harvested row stays in the saved game with a mark; otherwise a second device would bring it back.

The stall uses the panel of the shop. What it paid is added up in `shop.market`, since Taler always follow from what was done. Its prices are never above those of the shop, which a test checks.
