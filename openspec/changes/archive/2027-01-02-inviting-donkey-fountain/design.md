# Design

- **Seats like those of benches.** Whoever stands exactly on a seat sits, so neither the server nor saved games change. The seats on the rim come from `rimSeats`, next to those of the benches in `seatsOf`. There is none at the back, since nobody is drawn sitting from behind.
- **In front of the fountain.** The fountain is sorted by the northern edge of its basin, like a turned bench. So whoever sits on its sides is drawn in front of it, and whoever stands behind it is hidden by it.
- **The paving follows the fountain.** `rosette` works out the star from the place of the fountain, so the map needs no new data.
- **Invented looks.** That a donkey of bronze by Josef Baron stands on the real fountain is known, but no picture could be seen. Pose, basin and paving are our own.
