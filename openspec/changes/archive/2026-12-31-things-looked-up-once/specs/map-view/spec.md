## ADDED Requirements

### Requirement: Things in front of what moves are looked up once per frame

Where the game works out which things of the map stand in front of cars, people and animals, it SHALL look up the picture of each thing at most once per frame.

#### Scenario: Many cars beside one hedge

- **WHEN** several cars drive past the same hedge in the furthest view
- **THEN** the hedge covers each of them as before
- **AND** its picture is looked up once for the frame
