# Design

## Context

All games number the vehicles on the map in the same way, by their place in one list. A vehicle that every player has with them does not fit into that list.

## Decisions

- **Numbers from 90000 on** name the kind of a vehicle from a bag instead of a place in the list. The server accepts numbers below 100000, and a game that does not know them shows the player on foot.
- **One vehicle per rider, outside the list.** `Fleet` makes it when somebody gets on and removes it when they get off, so nothing is left lying around and nobody else can take it.
- **They are devices like the others**, in hand under the arm, so that no menu and no button is added on phones. The key T also gets off again.
- **The helmet belongs to the drawing of the rider**, not to the avatar. It covers hats and the top of the hair; long hair and beards stay visible. Its colour is that of the vehicle.
- **Speeds**: sprint 133, skates 150, skateboard 155, bicycle 165, go-kart 175, car 200 units per second.

## Risks

- On grass skates and skateboard are slower than walking, as skateboards were before.
