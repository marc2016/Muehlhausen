# trains Specification

## Purpose

Defines which trains run on the railway line, when, and what happens to whoever is in their way.

## Requirements

### Requirement: Trains run regularly

A passenger train and a freight train SHALL run regularly on the tracks of the map, in both directions and each on the right-hand track. All players SHALL see the same trains at the same time.

#### Scenario: Wait at the railway line

- **WHEN** a player waits beside the tracks for four minutes
- **THEN** a passenger train and a freight train have come by in each direction

### Requirement: The freight train carries loads

The wagons of the freight train SHALL carry visible loads.

#### Scenario: Freight train passes

- **WHEN** the freight train comes by
- **THEN** the player sees coal, containers, logs, a tank wagon and sand behind the engine

### Requirement: Trains follow the rails

Every wagon SHALL stay on the rails, also in curves, and SHALL cross the railway bridge above the street.

#### Scenario: Under the bridge

- **WHEN** a train crosses the bridge while the player is on the street below
- **THEN** the train is drawn above the player, who is not moved

### Requirement: Nobody is run over

A train SHALL move the player, passers-by, animals and vehicles that are on its track to the side, where there is room.

#### Scenario: Stand on the track

- **WHEN** a train reaches the player on the track
- **THEN** the character stands beside the track, unharmed

#### Scenario: Leave a car on the track

- **WHEN** a train reaches a car on the track
- **THEN** the car is pushed off the track and can still be driven

### Requirement: Trains can be heard

A train SHALL be louder the nearer it is, and SHALL whistle before a level crossing and when the player is on its track.

#### Scenario: Train comes near

- **WHEN** a train approaches the player
- **THEN** its rolling gets louder, and fades once it has passed

### Requirement: Trains shine at night

In the dark a train SHALL have headlights in front, and the coaches of the passenger train SHALL be lit.

#### Scenario: Night train

- **WHEN** a train comes by at night
- **THEN** its headlights light the track ahead
