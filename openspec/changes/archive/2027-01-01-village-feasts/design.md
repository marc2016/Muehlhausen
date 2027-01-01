# Design

## Decisions

- **Everything follows from the clock.** `feastAt` in `feasts.ts` says which feast is announced, stands or is open, so all players see the same one without news from the server, and admins can try it by setting the date.
- **Stalls are not part of the map data.** `sites.ts` lists them in metres and `GameMap.setStands` makes them solid while they stand. A test checks on the real map that there is room for each of them, for every guest, and that guests can reach their places.
- **Nothing is put up on top of somebody.** Where a vehicle, a camp or the player is, a stall waits until there is room.
- **The guests are of each player's own game**, like other passers-by. They are only there while a player is near.
- **Places without a car route**, so that no traffic has to be closed.
- **Posters keep their lamps.** A feast takes every second one and the other half with the next round, so both the feast and the usual posters can be seen everywhere.
- **The small posters do not draw with the pictures of the feasts**, because the worker that draws the ground loads them, too. The large pictures have a file of their own, `posterscenes.ts`.
- **The feast tunes** use the format of the other music: a polka composed for the game, and the old folk tune "O Tannenbaum".

## Risks

- A player who never has the game open on the day misses a feast. The posters name the date two weeks before.
