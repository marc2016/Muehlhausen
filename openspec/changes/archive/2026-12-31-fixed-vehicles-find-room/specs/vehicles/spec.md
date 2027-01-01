## MODIFIED Requirements

### Requirement: Cars stand in the village

Cars SHALL stand in car parks, in front of garages and near the place where the game starts, without blocking the streets. Where a larger model has no room, a small car SHALL stand instead. Every vehicle with a place of its own, such as the tow trucks and the emergency vehicles, SHALL find room there.

#### Scenario: Start the game

- **WHEN** a player starts the game
- **THEN** a car is only a few steps away

#### Scenario: Something new is put on the map

- **WHEN** a new thing on the map takes the place of a tow truck, a bus or an emergency vehicle
- **THEN** a test on the real map fails, instead of the vehicle silently missing
