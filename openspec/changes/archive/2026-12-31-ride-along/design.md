# Design

## Context

Each player's game moves its own vehicle and tells the others; the server passes that on and knows no vehicles. See proposal.md for the motivation.

## Decisions

### Whoever rides along names the driver, not the vehicle

The field `aboard` holds the id of the driver. The vehicle and its place follow from what the driver says, so the two can never disagree about where it is, and everything ends by itself when the driver gets out, leaves or loses the connection.

### Nobody asks the server for the seat

As with two players who take the same vehicle, waiting for an answer would delay every start. When two get in at the same moment, both see it, and the one with the higher id gets out again.

### The second person is drawn from the first

`companion.ts` derives the picture of a vehicle with two people from the one with a driver: mirrored where the driver sits on the left, and moved to both sides where the driver sits in the middle. So no model has to be drawn twice, and new vehicles have it at once.

## Risks / Trade-offs

- [Whoever rides along sees the drive about a quarter of a second late] → Nobody notices, because the camera moves with the vehicle.
