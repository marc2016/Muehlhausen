# post Specification

## Purpose

Defines who delivers letters and parcels in the village, when, and how they behave towards others on the street.

## Requirements

### Requirement: Letters and parcels are delivered
By day, a parcel van and a postman on a bicycle SHALL go round through all streets with houses, stop at houses and carry parcels and letters to the front doors. All players SHALL see them at the same place unless someone holds them up.

#### Scenario: Watch a delivery
- **WHEN** the van stops at a house
- **THEN** the driver gets out, carries a parcel to the door, says something, walks back and drives on, and the parcel stays at the door for a while

#### Scenario: Evening
- **WHEN** the clock of the village shows 20 o'clock
- **THEN** the post disappears as soon as it is out of view, and is out again from 7 o'clock

### Requirement: The post keeps to the street
The vehicles of the post SHALL drive on the right-hand side of the street and wait in front of the railway while a train comes.

#### Scenario: Train comes
- **WHEN** the van reaches the level crossing shortly before a train
- **THEN** it waits in front of the track until the train has passed

### Requirement: The post runs nobody over
The vehicles of the post SHALL stop for players in their way as long as they stand there, and SHALL go around parked vehicles where there is room.

#### Scenario: Stand in the way
- **WHEN** a player stands on the street in front of the van
- **THEN** the van stops, its driver complains after a few seconds, and it drives on once the way is free

#### Scenario: Parked car
- **WHEN** a car is parked on the lane of the van
- **THEN** the van drives past it

### Requirement: The post can be found
The mini map and the map of the village SHALL show where the van and the postman are while the player has switched on the post in the filter of the map.

#### Scenario: Look at the map
- **WHEN** the post is out and the player opens the map of the village and switches on "Post"
- **THEN** one sign shows the van and another one the postman

### Requirement: The post does not block itself
When the van and the postman wait for each other, the postman SHALL pass the van after a few seconds.

#### Scenario: Meet in a narrow street
- **WHEN** the van and the postman meet where there is no room to go around
- **THEN** both are on their way again within seconds
