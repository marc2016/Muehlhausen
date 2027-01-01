# Design

## Decisions

- **Seconds of play since being full are saved,** as a whole number. A game from before has none, which means full, so nobody starts hungry.
- **Two devices add up.** Time and food since the common copy both count, as with other numbers in the game.
- **Eating has one place.** `Play.eat` serves all food out of the hand, also in the pub and the brewery, and `Play.dine` what is made at a camp.
- **The row is one canvas** that is drawn again only when half a pretzel goes or comes, so it costs nothing per frame.

## Risks

- The lowest phones held sideways have little room between the mini map and the joystick, so the row is as high as the icon and not more.
