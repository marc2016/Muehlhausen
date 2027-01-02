# Design

Each of the two kinds of clouds is one picture of 512 x 512 pixels that repeats every 512 metres, without a seam. It lies over the view as a single sprite, as the rain does, so it costs one more layer per frame and nothing else. The picture is painted when it is needed for the first time, after the village is shown, for at most two milliseconds of a frame.

Where a cloud is follows from the place on the map and the real time alone. So it stays over the same house when the player walks on, and all players see the same. The wind takes them to the east and a little to the north with 3.5 metres a second, slower than a car.

They lie above houses and people, and below what flies, signs over the map and the night.

## Not done

The shadows of houses and trees do not fade while a cloud is above them; they only get darker together. Spring and autumn have none, as Marc asked for summer.
