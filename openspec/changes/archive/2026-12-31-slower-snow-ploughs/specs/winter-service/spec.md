## ADDED Requirements

### Requirement: The service drives slowly

The vehicles SHALL drive at no more than about 30 km/h, however large the map is, and there SHALL be four of them. Streets SHALL turn white slowly enough that each lane is free of snow for a good part of the time between two vehicles in heavy snow.

#### Scenario: Watch a vehicle

- **WHEN** a vehicle drives along a straight street without waiting for anything
- **THEN** it is slower than the cars of the villagers

#### Scenario: The map grows

- **WHEN** streets are added to the map
- **THEN** each lane has its turn less often, and the vehicles are neither faster nor more
