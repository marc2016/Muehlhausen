# riding-along Specification

## Purpose

Defines how players ride along in taxis, buses and carriages with a driver, and where these take them.

## Requirements

### Requirement: Drive or ride along

Beside a taxi, and beside a bus of the line with a driver, a player on foot SHALL be offered two actions, "Fahren" and "Mitfahren", by button and by key. "Fahren" SHALL give them the wheel as with other vehicles. "Mitfahren" SHALL seat them beside the driver once the vehicle stands.

#### Scenario: Ride along

- **WHEN** a player taps "Mitfahren" beside a taxi
- **THEN** they sit in it, the driver stays, and a choice of where to go opens

#### Scenario: Drive

- **WHEN** a player taps "Fahren" beside a bus with a driver
- **THEN** the driver gets out and the player has the wheel

### Requirement: A taxi drives to a goal or around

In a taxi the player SHALL choose between a goal on the map and driving around. To a goal the taxi SHALL take the streets, stop at the side of the street nearest to it and stay there until the player gets out. Without a goal it SHALL drive along random streets of the whole map without leaving it. The player SHALL be able to choose again at any time, and to get out anywhere. The fare SHALL be paid when they get out and never be more than they have.

#### Scenario: At the goal

- **WHEN** the taxi has reached the goal
- **THEN** it stands there with the player in it, and it stays there after the player has got out

#### Scenario: Out on the way

- **WHEN** the player wants to get out on the way
- **THEN** the taxi stops and lets them out beside it

### Requirement: A bus takes the player to a stop

In a bus the map of the village SHALL open and show the way of its line and the stops ahead. The player SHALL choose one of these stops, or ride along without a goal. A tap on the map SHALL choose the stop of the line that is nearest to it. The map SHALL name the line and where the bus goes. At the chosen stop the player SHALL get out by themselves, and the bus SHALL go on. Otherwise they SHALL get out at the next stop after they have asked for it. The player SHALL be able to choose again at any time.

#### Scenario: Choose on the map

- **WHEN** a player has got into a bus with "Mitfahren" and taps a place on the map
- **THEN** the nearest stop of the line is marked and named, and "Hinfahren" makes the bus take them there

#### Scenario: Without a goal

- **WHEN** the player taps "Ohne Ziel" or closes the map
- **THEN** they ride along until they want to get out

#### Scenario: At the chosen stop

- **WHEN** the bus opens its doors at the stop that the player has chosen
- **THEN** the player stands beside the bus, and the bus drives on

### Requirement: Ride along in a carriage

Beside a carriage that nobody drives, a player on foot SHALL be offered "Fahren" and "Mitfahren". With "Mitfahren" a coachman with a top hat SHALL drive, to a goal on the map or around, as a taxi does. The coachman SHALL take streets in the villages and tracks through the fields, SHALL only cross the B1 and SHALL stay out of the town. Where the player drives the carriage, none of this SHALL limit them.

#### Scenario: Along a track

- **WHEN** the player chooses a goal beside a track in the fields
- **THEN** the carriage takes them there along the track and stays there

#### Scenario: Not in the town

- **WHEN** the player chooses a goal that only streets of the town lead to
- **THEN** the coachman says that the carriage does not go there, or stops at the nearest street outside

#### Scenario: From a meadow

- **WHEN** the carriage stands in a yard or on a meadow with a street nearby
- **THEN** the coachman first drives around what stands there to that street
