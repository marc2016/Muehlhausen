# buses Specification

## Purpose

Defines the lines, the stops and the passengers of the buses, and how the player drives one.

## Requirements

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
Lines 1 and 3 SHALL lead past the station of Mühlhausen in both directions, and buses SHALL stop there without standing on the railway.

#### Scenario: Wait at the station
- **WHEN** the player waits at the stop "Bahnhof"
- **THEN** a bus comes and opens its doors there

### Requirement: The plan at a stop can be read
Whoever stands on foot at the sign of a bus stop SHALL be able to look at its plan. It SHALL name the stop and tell about when the next buses come there, with the line and where each goes, the soonest first, and SHALL follow the buses while it is open. For each line that stops there it SHALL show the way with the place of the stop, and the stops that follow with about how many minutes it takes to get there. It SHALL only tell of buses that stop at this sign, not of those on the other side of the street.

#### Scenario: Look for the next bus
- **WHEN** the player stands at a bus stop and presses "Fahrplan"
- **THEN** the plan opens and says at the top which bus comes next, where it goes and in about how many minutes

#### Scenario: The bus arrives
- **WHEN** a bus opens its doors at the stop while the plan is open
- **THEN** the plan says that it stands there now

#### Scenario: Walk on
- **WHEN** the player closes the plan
- **THEN** they can walk on at once

### Requirement: Buses keep to the one-way ring of Unna
On the ring around the old town of Unna buses SHALL drive anticlockwise only.

#### Scenario: Leave the bus station
- **WHEN** a bus of line 4 or 5 leaves the bus station of Unna
- **THEN** it drives on to the west through the Ringtunnel
