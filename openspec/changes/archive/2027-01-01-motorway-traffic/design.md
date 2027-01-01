# Design

## Context

The villagers' cars look for their way, avoid others and are few. On a motorway dozens are in view when zoomed out, and phones have to keep up.

## Decisions

- **Where everybody is follows from the time alone.** Each lane has places that pass the map one after another and are filled by lot. All players see the same without the server, and nothing is worked out for vehicles out of view. Simulating each vehicle was rejected for its cost.
- **Only guests of the rest areas look out.** Their way there and back is fixed, with times from speeds that fit the bends. Where the player is near, somebody in the way delays them; they return into a gap. Their places on the slow lane are kept free for them.
- **Semi-trailers are one picture with their tractor unit**, as there are no narrow bends on the motorway. The worker that prepares vehicle shapes does so for them, too. Only large vehicles that parked there for good or lorries of one piece are at the rest areas.
- **Pictures take a few milliseconds of each frame.** Until the picture of a vehicle is ready, one that is ready takes its place, and stays until it is out of view.
- **The rest areas come last in the map build and draw no lots**, so that nothing else on the map moves.

## Risks

- Players whose clocks differ see guests of a rest area at different places; they only pass each other, as with trains.
