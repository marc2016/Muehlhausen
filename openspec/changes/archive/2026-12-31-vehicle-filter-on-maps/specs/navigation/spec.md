## ADDED Requirements

### Requirement: The way follows a moving goal

When the player is led to a vehicle that drives on, the way SHALL lead to where the vehicle is now. If the vehicle is no longer there, the game SHALL say so and end the navigation.

#### Scenario: Follow a bus

- **WHEN** a player is led to a bus and the bus drives to another street
- **THEN** the way changes and leads to the bus
