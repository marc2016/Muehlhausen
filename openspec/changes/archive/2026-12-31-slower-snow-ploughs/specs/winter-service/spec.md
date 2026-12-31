## ADDED Requirements

### Requirement: The service drives slowly
The vehicles SHALL drive at no more than about 30 km/h, however large the map is, and SHALL still clear each lane every eight minutes.

#### Scenario: Watch a vehicle
- **WHEN** a vehicle drives along a straight street without waiting for anything
- **THEN** it is slower than the cars of the villagers

#### Scenario: The map grows
- **WHEN** streets are added to the map
- **THEN** more vehicles are on their way, instead of faster ones
