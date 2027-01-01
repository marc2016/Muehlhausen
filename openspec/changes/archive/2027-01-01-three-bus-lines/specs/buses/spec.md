# buses

## MODIFIED Requirements

### Requirement: Buses drive a line

Buses SHALL drive three lines, each in both directions, and SHALL stop at the bus stops of their line. On the street they SHALL behave like the other cars: they wait for people, trains, red lights and oncoming cars. A bus SHALL come to each stop of a line about as often as to those of the others.

#### Scenario: Wait at a stop

- **WHEN** the player stays at a stop of a line
- **THEN** a bus comes after some minutes, stands there for a few seconds and drives on

#### Scenario: A train comes

- **WHEN** a bus comes to the level crossing and a train is near
- **THEN** it waits in front of the crossing

### Requirement: Buses stop at the station

Lines 1 and 3 SHALL lead past the station of Mühlhausen in both directions, and buses SHALL stop there without standing on the railway.

#### Scenario: Wait at the station

- **WHEN** the player waits at the stop "Bahnhof"
- **THEN** a bus comes and opens its doors there

## ADDED Requirements

### Requirement: Each line has places of its own

Line 1 SHALL go round the village, line 2 SHALL join Uelzen and its station with the Osterfeldschule, the Denkmal and the Dorfstraße, and line 3 SHALL join the station of Mühlhausen with the lake, the Werler Straße, Lünern and the Mühlhauser Berg. Lines SHALL share only a few stops, at which people change.

#### Scenario: From Uelzen to the lake

- **WHEN** the player gets on line 2 in Uelzen, changes to line 1 at the Denkmal and to line 3 at the station
- **THEN** they get to the stop "See" near the jetty
