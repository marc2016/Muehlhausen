## ADDED Requirements

### Requirement: Far vehicles cost nothing

Where the game looks for the vehicle next to the player, for vehicles in the way of a car or for vehicles in the way of a train, it SHALL rule out those that are too far away before it measures anything else.

#### Scenario: A train passes

- **WHEN** a train runs through the village
- **THEN** only vehicles near the train are checked against its track
- **AND** a vehicle on the track is still moved out of the way
