# winter-service Specification

## Purpose

Ploughs that drive through the village in winter, clear the streets of snow and salt them.

## Requirements

### Requirement: Streets are cleared in winter
While snow lies in winter, vehicles with a snow blade SHALL drive on the right-hand side through the connected streets of the village on their own, and SHALL clear the lane that they drive on. Without snow they SHALL NOT be there. All players SHALL see the same vehicles at the same time.

#### Scenario: Wait at a street in January
- **WHEN** a player waits beside a village street for sixteen minutes in January while snow lies
- **THEN** a vehicle has come by in each direction, and the lane behind it is free of snow

#### Scenario: Play in July
- **WHEN** a player plays in July
- **THEN** no such vehicle is on its way

### Requirement: Salt is spread
The vehicles SHALL spread salt that can be seen on the cleared lane, and snow SHALL settle there again only after some time.

#### Scenario: Snow after clearing
- **WHEN** a lane was just cleared and it goes on snowing
- **THEN** the lane first stays free with salt on it, and later slowly turns white

### Requirement: The service harms nobody
The vehicles SHALL stop in front of a player for up to a minute. They SHALL move passers-by, animals and parked vehicles out of their way, where there is room, and SHALL NOT be on the level crossing together with a train.

#### Scenario: Stand on the street
- **WHEN** a vehicle comes to the player on the street
- **THEN** it stops in front of them, and goes on once the way is free

#### Scenario: Block the street for good
- **WHEN** the player has stood in front of a vehicle for more than a minute
- **THEN** it goes on, and the character stands beside it, unharmed

#### Scenario: Train at the level crossing
- **WHEN** a train is about to pass the level crossing
- **THEN** a vehicle on its way there waits in front of it

### Requirement: The service has lights
The vehicles SHALL have flashing yellow lights, and headlights at night.

#### Scenario: Night
- **WHEN** a vehicle comes by at night
- **THEN** its headlights light the street and its yellow lights flash

### Requirement: The service drives slowly
The vehicles SHALL drive at no more than about 30 km/h, however large the map is, and there SHALL be four of them. Streets SHALL turn white slowly enough that each lane is free of snow for a good part of the time between two vehicles in heavy snow.

#### Scenario: Watch a vehicle
- **WHEN** a vehicle drives along a straight street without waiting for anything
- **THEN** it is slower than the cars of the villagers

#### Scenario: The map grows
- **WHEN** streets are added to the map
- **THEN** each lane has its turn less often, and the vehicles are neither faster nor more

### Requirement: Players clear streets
A snow plough that a player drives forwards SHALL clear the snow from the street under its blade and spread salt, for all who see it, and SHALL have its yellow lights on.

#### Scenario: Drive a plough
- **WHEN** a player drives a borrowed plough along a snowy street
- **THEN** a cleared lane with salt is behind it, which slowly turns white again

### Requirement: No lines of snow behind the plough

A snow plough that a player drives SHALL clear the whole width of its blade without gaps, in every part of the map.

#### Scenario: Clear a street in Unna

- **WHEN** a player drives a plough through a snowy street in Unna
- **THEN** no white lines remain across the cleared lane
