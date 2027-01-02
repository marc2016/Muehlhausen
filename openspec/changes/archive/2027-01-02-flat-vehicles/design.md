# Design

## Decisions

- **The models stay.** Every vehicle is still a shape of small cubes, so new ones need nothing else. Only the projection changes: of the depth 12 % is seen from the side and 30 % from the front (`tilt`), instead of all of it.
- **Flat colours.** The side that is turned away is only half a tone darker, upper edges get light, and the shadow counts only the lowest part of a vehicle.
- **People are drawings, not shapes.** `bust` takes head and body from `person`, so that hair, hats, beards and glasses are those on foot. Half from the front only the face moves. The round 3D heads are gone.
- **The front stays in its place.** A vehicle that points up or down looks much shorter than it is on the map. Its front is drawn where it is, so that a lorry stops at a wall and not far from it; the rear moves up. Short vehicles stay in their middle, or a bicycle would jump when it turns.
- **What belongs together moves together.** A trailer, a car on a tow truck and horses are moved up to what pulls them. A trailer that is hitched or left glides to its new place in 0.4 seconds.
- **In the way where it is seen.** Otherwise people would run into an invisible wall behind a lorry. The moving vehicle itself, the distances in traffic and the tracks in the snow keep their real measures.
- **From above stays possible.** Trains run on rings of track, where short wagons would have gaps between them, and goods lie on the ground. They use `paintFromAbove`.
- **Columns instead of rows.** What a line of sight passes is the same for a whole column of the picture, so it is worked out once and holds only what is filled. Measured in the same browser a bus takes 5 ms instead of 13, a helicopter 5 instead of 20.

## Risks

- Up and down the screen a trailer and its real place differ; whoever steps to its real end from behind finds its door or ramp a little further down than it is drawn.
