# Design

## Beer is food

The beers and their ingredients are entries of `FOODS`. So the pantry, the merging of saved games, taking something in hand and showing it to others work without anything new.

## Casks

A cask is `{ id, beer, count, ready, at }` in the list `brews` of the saved game; `id` is the time at which it was filled. A cask is emptied at once. When two devices played apart, casks are put together by their ids, and one that was emptied on either device stays gone.

## Giving beer away

A beer that is put down is a mark `beer`, as trunks and holes are. Taking it makes a mark `taken`, which removes the beer in the same place and is over after a second. Everybody sees it, and it needs no new messages. The counter in the brewery uses the same marks at places below the roof of the barn, where the map does not show them.

## Seeing each other in the brewery

Inside a house the map sleeps, and until now nothing was sent. In the brewery the game goes on sending the place in front of the door, with the place in the room in an optional field `inside`. Others hide such a player on the map and show them in the room if they are in it too.
