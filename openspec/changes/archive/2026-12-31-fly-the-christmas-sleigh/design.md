# Design

## The sleigh is a vehicle of its own for each player

Vehicles on the map are named in messages by their place in one list, so there would be one sleigh for all. Like a skateboard from the bag, the sleigh therefore belongs to the player who flies it and has a number of its own in messages. The server passes it on without knowing it, and an older page shows the player on foot.

## Seen from the side

All other vehicles are models drawn in 32 directions. The sleigh uses the pictures in which Father Christmas already flies, with the player in his seat, so that it is the same sleigh. It looks to the left or right, and its front rises or sinks with the way up or down the screen. On the ground it always stands lengthwise.

## Flying

`fly` takes what differs between a helicopter and the sleigh as a `Craft`. After five minutes the game steers: to the nearest ground with room for the whole team, not on a street and preferably on a meadow. If it finds none within 40 seconds, the player is put down beside whatever is below.

## What is saved

The year, the numbers of the presents found and the seconds flown. So a page that is loaded again does not give a second flight. Two devices put their finds together, and the longer flight counts. A flight that began before midnight may go on after it.
