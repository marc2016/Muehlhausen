## Context

Every player in the village already sees where all others are and what they are called. The chat already tells the number of an account, which stays the same after a new connection or a new name.

## Decisions

- **The list is one-sided.** Adding somebody needs no answer, as in the draft with its button "Dazu", and the other is not told. It gives nothing away that the maps do not show already. Requests that have to be accepted were the alternative; they can still come later.
- **The server keeps the list**, not the saved game: so it is the same on all devices, names and faces are always the current ones, and a deleted account vanishes from all lists.
- **Only somebody who is in the village can be added.** Otherwise the names of all accounts could be read by counting through the numbers.
- **At most 100 friends** per account.
- **Where friends are comes from the positions the game has anyway**, so nothing new is sent all the time.
- **The way follows the friend** with what already leads to vehicles that move.

## Risks / Trade-offs

- [Whoever does not want to be found cannot hide] → True already, since all maps show all players.
- [An old server does not tell the accounts] → Nobody can be added then, and the list says that it cannot be loaded.
