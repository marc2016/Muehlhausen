# buses Specification

## Purpose

Defines the line, the stops and the passengers of the buses, and how the player drives one.

## Requirements

### Requirement: Buses drive a line
Buses SHALL drive a line through the village in both directions and SHALL stop at its bus stops, which are where OpenStreetMap has them. On the street they SHALL behave like the other cars: they wait for people, trains, red lights and oncoming cars.

#### Scenario: Wait at a stop
- **WHEN** the player stays at a stop of the line
- **THEN** a bus comes after some minutes, stands there for a few seconds and drives on

#### Scenario: A train comes
- **WHEN** a bus comes to the level crossing and a train is near
- **THEN** it waits in front of the crossing

### Requirement: Villagers ride along
Passers-by SHALL wait at the stops of the line, get on when a bus stands there, and get off at a later stop, from where they walk on. They SHALL NOT appear or vanish in view other than through the door of a bus. Late at night nobody SHALL wait there.

#### Scenario: The bus comes
- **WHEN** a bus stands at a stop where someone waits
- **THEN** first those get off who want to, then those who wait walk to the door and get on, and the bus drives on

#### Scenario: A stop at night
- **WHEN** the player comes to a stop at three in the morning
- **THEN** nobody waits there

### Requirement: The player drives a bus
The player SHALL be able to ask for a bus as for any other car. While the player drives a bus and stands with its doors at a stop, passengers SHALL get off and on as in any other bus. Passengers who are in it when the player takes over SHALL stay.

#### Scenario: Pick someone up
- **WHEN** the player stops a bus beside a stop where people wait
- **THEN** they get on, and the player sees how many passengers are in the bus

#### Scenario: Drive off too early
- **WHEN** the player drives off while someone is still on the way to the door
- **THEN** that person goes back to the stop and waits for the next bus

#### Scenario: Leave the bus
- **WHEN** the player has left a bus and gone away
- **THEN** after a while it drives its line again

### Requirement: Buses stop at the station
The line SHALL lead past the station in both directions, and buses SHALL stop there without standing on the railway.

#### Scenario: Wait at the station
- **WHEN** the player waits at the stop "Bahnhof"
- **THEN** a bus comes and opens its doors there
