# trains

## ADDED Requirements

### Requirement: Trains from outside pass through

Freight trains SHALL come in from outside the map, pass through without stopping and leave the map again, in both directions on the main line and on the line to Hamm.

#### Scenario: Wait beside the main line

- **WHEN** a player waits beside the main line for four minutes
- **THEN** a train from outside has passed in each direction

### Requirement: A steam train passes now and then

About every eight minutes a steam train SHALL pass on the main line in place of a freight train. Smoke SHALL rise from its chimney, its strokes and its own whistle SHALL be heard, and its coaches SHALL be lit at night.

#### Scenario: Steam train passes

- **WHEN** the steam train goes by
- **THEN** its smoke stays behind it, rises and fades

### Requirement: Trains keep their distance

Wherever tracks meet, cross or are shared, at least half a minute SHALL lie between two trains.

#### Scenario: Where the loops join the main line

- **WHEN** a train has passed the switch
- **THEN** the next train reaches it more than half a minute later

## MODIFIED Requirements

### Requirement: The regional train stops at the station

Regional trains SHALL stop beside the platform of their track at every station on their way, wait there for some seconds and go on. Other trains SHALL pass through without stopping. All players SHALL see a train at the same place also while it stops.

#### Scenario: Wait on the platform

- **WHEN** a player waits on a platform for four minutes
- **THEN** a regional train has slowed down, stood beside the platform and left again

#### Scenario: Freight train

- **WHEN** a freight train reaches the station
- **THEN** it passes through at its even speed

### Requirement: A train runs round the village

A regional train SHALL always be on its way on the small loop around Mühlhausen, and one in each direction on the large loop by way of Uelzen and Mühlhausen Nord. Each SHALL be back at the same place after one period of the timetable and SHALL never leave the map.

#### Scenario: Wait at the station in the north

- **WHEN** a player waits at the station Mühlhausen Nord for four minutes
- **THEN** trains to Mühlhausen and to Uelzen have stood at the platforms

#### Scenario: Shared track

- **WHEN** two trains of the loops use the same track
- **THEN** more than half a minute lies between them

### Requirement: Players ride the train of the loop

While a regional train stands at a station, a player on its platform SHALL be able to get in, SHALL then move along with the train, and SHALL be able to get off onto the platform at every stop or stay for as many rounds as they like. While the train moves nobody SHALL be able to get off.

#### Scenario: Ride to the other station

- **WHEN** a player gets in at the station Mühlhausen and gets off at the next stop of the small loop
- **THEN** the character stands on the platform of the station Mühlhausen Nord

#### Scenario: Ride in a circle

- **WHEN** a player gets in at the station Mühlhausen and stays in the train
- **THEN** the train stops in Uelzen and in Mühlhausen Nord and comes back to Mühlhausen, and never leaves the map

#### Scenario: On the way

- **WHEN** the train moves
- **THEN** the view follows it, the next stop has been announced, and there is no button to get off

#### Scenario: Load the game again

- **WHEN** a player reloads the page during the ride
- **THEN** the character stands on the platform where they got in

### Requirement: Regional trains connect Mühlhausen and Uelzen

Regional trains of the large loop SHALL take players along between Mühlhausen, Uelzen and Mühlhausen Nord in both directions.

#### Scenario: Ride to Uelzen

- **WHEN** a player gets into a train to Uelzen at the station Mühlhausen and gets off at the next stop
- **THEN** the character stands on the platform in Uelzen

### Requirement: Trains run on the line to Hamm

Regional and freight trains SHALL run in both directions on the line that passes Uelzen in the west. Where streets cross it there SHALL be gates, which close before a train comes.

#### Scenario: Wait at the crossing

- **WHEN** a train is about to cross a street on this line
- **THEN** both gates are down before it is there

## REMOVED Requirements

### Requirement: Trains that leave the village take nobody along

**Reason**: Trains that leave the map no longer stop at a station.

**Migration**: None.
