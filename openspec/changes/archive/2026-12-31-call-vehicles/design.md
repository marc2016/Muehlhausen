## Context

Villagers already drive cars near the player, and buses drive a fixed way with stops. All vehicles have a number that is the same in every game, so that others see what a player drives.

## Decisions

- **Called vehicles are existing ones.** A car comes from those of the villagers or from where one stands unused out of view, so the others see it as soon as the player drives it. New vehicles would have needed a change of the server protocol.
- **It drives like a bus with a single stop.** `Traffic.send` with a fixed way and `Halts` already glides out of view and drives with care in view. The vehicle sets out only shortly before its time is over, just out of view and towards where the player is then.
- **Also into dead ends and along tracks.** `Roads.open` keeps the dead ends, narrow streets and tracks that `Roads.next` leaves out, because nobody has to turn round there: the vehicle stays. Wide streets are preferred.
- **Waiting times are one table** in `calls/orders.ts`, and calling costs nothing. The owner has not decided on either yet.
- **One call at a time.** Another one takes its place until the vehicle is in view.
- **Villagers do not tidy away** a vehicle that has just been brought, although it may be in the way of others for a while.

## Risks / Trade-offs

- [Far from every street a car cannot get to the player] → It stops at the nearest street, and the phone leads there.
- [No room for the helicopter] → The phone says so at once instead of sending it.
- [Each game has its own traffic] → Others see a called vehicle only once the player drives it, as with cars of villagers.
