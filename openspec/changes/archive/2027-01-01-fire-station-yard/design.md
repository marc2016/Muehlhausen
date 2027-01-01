# Design

## Decisions

- **The gate is a hole.** The picture of the building has a hole where the gate is. The floor and the back wall of the garage belong to the ground below, so a vehicle in there is drawn between the two, as anywhere else. The gate itself is something that moves, like the gates of the level crossing.
- **Below the lintel.** A vehicle whose rear is still in the garage keeps a depth behind the front, so that its roof does not jump over the wall while it drives out.
- **The place decides.** The gate asks who is near, in each game for itself. All players know where the others are, so nothing is sent.
- **The bay is always free, only the gate closes.** So the fire engine can be parked there and put back there by the existing code.
- **A ground of its own.** `forecourt` is drawn from the foot of the gate, so that lines and letters keep their place.

## Risks

- A vehicle longer than the garage does not fit in; then the gate stays open behind it.
