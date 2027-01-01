## ADDED Requirements

### Requirement: Vehicles out of view take little of each frame

While the map is shown, getting vehicles ready that are not in view yet SHALL take only a small part of each frame, less than for those in view.

#### Scenario: Many vehicles near the start

- **WHEN** the game has started in a place with many vehicles around it
- **THEN** their pictures are made little by little, without slowing the game down
