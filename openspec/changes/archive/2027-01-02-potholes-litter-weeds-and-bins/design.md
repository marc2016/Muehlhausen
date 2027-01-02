# Design

## Places follow from the clock

Every few minutes a number comes up for each kind, and a hash of it gives the place, as with the gullies. So all players have the same without the server. At the start only one place is found in each frame, so that the game does not start later.

## Tidied places are marks

A mark of the kind `tidied` stands at the middle of a place, with the kind as its `sort`. It counts only for what came up before it, since a bin gets full again. It stays for six hours, as long as anything can wait. A second mark at the same place replaces the first.

Taler are counted under `jobs` in the saved game, which needs no new part there.

## One task for each kind

There are about twenty places of each kind on the whole map. Single tasks would fill the list, so each kind is one that leads to the nearest place.

## Walls

Graffiti need a piece of wall without doors and windows that no tree or house hides: left of the first gate of a hall, or a gap on the ground floor of a house or garage close to a street.
