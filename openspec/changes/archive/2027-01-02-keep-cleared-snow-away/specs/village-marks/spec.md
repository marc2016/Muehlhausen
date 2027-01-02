# village-marks Delta

## ADDED Requirements

### Requirement: Cleared places stay clear

What a player clears on foot SHALL stay clear while they go on clearing for at least two minutes without a break. Pieces that reach the server close together SHALL all count.

#### Scenario: Clear a large place

- **WHEN** a player pushes the snow shovel over a car park for two minutes
- **THEN** the lanes that they cleared first are still clear

#### Scenario: A slow connection

- **WHEN** three pieces of a lane are held up and reach the server at the same moment
- **THEN** all three are clear for everybody
