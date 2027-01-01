# riding-along Specification

## Purpose

Defines how players ride along in taxis and buses with a driver, and where these take them.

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

In a bus the player SHALL choose between a stop of its line and riding along without a goal. At the chosen stop they SHALL get out by themselves, and the bus SHALL go on. Otherwise they SHALL get out at the next stop after they have asked for it.

#### Scenario: At the chosen stop

- **WHEN** the bus opens its doors at the stop that the player has chosen
- **THEN** the player stands beside the bus, and the bus drives on
