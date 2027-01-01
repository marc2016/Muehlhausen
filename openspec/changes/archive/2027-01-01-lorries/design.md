# Design

## Decisions

- **A semi-trailer lies above its tractor unit,** so neither picture belongs wholly in front of the other. The unit is drawn in two layers while a trailer is on it: the frame always below the trailer, the cabin in front of it or behind it, depending on where the unit points. The shadows of both are below all layers.
- **The pin is inside the trailer,** unlike the eye of a drawbar. While the player backs up, the front of a semi-trailer does not count as an obstacle for a tractor unit that points roughly the same way.
- **A semi-trailer turns about a point in front of its real axles.** With the real distance it would not get around the corners in the village.
- **A tipper needs no new message.** That its body is up is told as `work`; whether it is empty follows in each game from that and from where it stands.
