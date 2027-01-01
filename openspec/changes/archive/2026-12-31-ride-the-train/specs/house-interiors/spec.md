## MODIFIED Requirements

### Requirement: Homes are open, other buildings are closed

Every house with a visible front door SHALL be open to the player. The cow barn of the dairy farm and both station buildings SHALL be open, too. Garages, other barns, halls and other named public buildings SHALL stay closed.

#### Scenario: Walk against a garage

- **WHEN** the player walks against the gate of a garage
- **THEN** the character stops in front of it

#### Scenario: Visit the cows

- **WHEN** the player walks into the open gate of the cow barn
- **THEN** the inside of the barn appears, with the player in the alley between the cows

## ADDED Requirements

### Requirement: The station hall shows the next trains

Inside a station building there SHALL be a waiting hall with a board that shows the next departures from this station and counts down to them, and a counter where the player is told the next train of the loop.

#### Scenario: Look at the board

- **WHEN** a player is in the hall
- **THEN** the board shows where the next trains go and in how many minutes and seconds they leave

#### Scenario: Ask at the counter

- **WHEN** the player presses the button at the counter
- **THEN** the game says when the next train of the loop leaves and where it stops next
