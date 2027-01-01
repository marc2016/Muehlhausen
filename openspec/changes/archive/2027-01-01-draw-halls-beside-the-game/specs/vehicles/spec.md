## ADDED Requirements

### Requirement: Pictures of vehicles are drawn in parts

The picture of a vehicle for a new heading SHALL be drawn over as many frames as it needs within the time that vehicles have in each frame; until it is there the vehicle SHALL keep the picture it had.

#### Scenario: A lorry turns

- **WHEN** a lorry turns to a heading in which it was not seen before
- **THEN** it keeps its last picture for a few frames and no frame waits for the new one
