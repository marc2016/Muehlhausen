# buses

## MODIFIED Requirements

### Requirement: Buses drive a line
Buses SHALL drive five lines, in both directions or round in one where streets are one-way, and SHALL stop at the bus stops of their line. On the street they SHALL behave like the other cars: they wait for people, trains, red lights and oncoming cars. A bus SHALL come to each stop of a line about as often as to those of the others.

#### Scenario: Wait at a stop
- **WHEN** the player stays at a stop of a line
- **THEN** a bus comes after some minutes, stands there for a few seconds and drives on

#### Scenario: A train comes
- **WHEN** a bus comes to the level crossing and a train is near
- **THEN** it waits in front of the crossing

### Requirement: Each line has places of its own
Line 1 SHALL go round the village, line 2 SHALL join Uelzen and its station with the Osterfeldschule, the Denkmal and the Dorfstraße, and line 3 SHALL join the station of Mühlhausen with the lake, the Werler Straße, Lünern and the Mühlhauser Berg. Line 4 SHALL join the station of Mühlhausen with the bus station, the hospital, the Lindenbrauerei and the market of Unna, and line 5 SHALL join Uelzen with the bus station, the Kreishaus and the Kurpark of Unna. Lines SHALL share only a few stops, at which people change.

#### Scenario: From Uelzen to the lake
- **WHEN** the player gets on line 2 in Uelzen, changes to line 1 at the Denkmal and to line 3 at the station
- **THEN** they get to the stop "See" near the jetty

#### Scenario: From the village to the market of Unna
- **WHEN** the player gets on line 4 at the station of Mühlhausen and chooses "Markt / Ostring"
- **THEN** the bus takes them there without a change

## ADDED Requirements

### Requirement: Buses keep to the one-way ring of Unna
On the ring around the old town of Unna buses SHALL drive anticlockwise only.

#### Scenario: Leave the bus station
- **WHEN** a bus of line 4 or 5 leaves the bus station of Unna
- **THEN** it drives on to the west through the Ringtunnel
