## ADDED Requirements

### Requirement: Many vehicles do not slow the start

The game SHALL look for places for animals without measuring the distance to vehicles that are far away.

#### Scenario: Village full of vehicles

- **WHEN** the game starts and hundreds of vehicles stand in the village
- **THEN** a vehicle far from a place is skipped without measuring its distance
- **AND** a place counts as blocked exactly when it lies on a vehicle
