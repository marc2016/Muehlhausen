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

### Requirement: The regional train stops at the station
Regional trains SHALL stop beside the platform of their track at every station on their way, wait there for some seconds and go on. Other trains SHALL pass through without stopping. All players SHALL see a train at the same place also while it stops.

#### Scenario: Wait on the platform
- **WHEN** a player waits on a platform for four minutes
- **THEN** a regional train has slowed down, stood beside the platform and left again

#### Scenario: Freight train
- **WHEN** a freight train reaches the station
- **THEN** it passes through at its even speed

### Requirement: Gates close the level crossing
The level crossing at the Mühlhausener Hellweg SHALL have a gate on each side, which closes before a train comes and opens once it has passed.

#### Scenario: A train comes
- **WHEN** a train is about to reach the level crossing
- **THEN** both gates are down before it is there

#### Scenario: A train waits at the station
- **WHEN** the regional train to the east has just stopped before the level crossing
- **THEN** the gates are open until it is about to go on

### Requirement: A train runs round the village
A regional train SHALL always be on its way on the small loop around Mühlhausen, and one in each direction on the large loop by way of Uelzen and Mühlhausen Nord. Each SHALL be back at the same place after one period of the timetable and SHALL never leave the map.

#### Scenario: Wait at the station in the north
- **WHEN** a player waits at the station Mühlhausen Nord for four minutes
- **THEN** trains to Mühlhausen and to Uelzen have stood at the platforms

#### Scenario: Shared track
- **WHEN** two trains of the loops use the same track
- **THEN** more than half a minute lies between them

### Requirement: Gates close the crossings of the loop
Where the loop crosses an asphalt street there SHALL be gates, which close before the train comes and open once it has passed.

#### Scenario: Drive on the Heerener Straße
- **WHEN** the train is about to cross the street
- **THEN** both gates are down before it is there

### Requirement: Far from every train costs nothing
Whether a vehicle has to get out of the way of a train, and whether a gate has to close, SHALL be decided by one distance to each train wherever no train is near. Nothing that a train reaches SHALL be ruled out by this.

#### Scenario: No train is near
- **WHEN** no train is within its own length and a margin of a vehicle or a gate
- **THEN** the vehicle or gate is not measured against the track

#### Scenario: A train arrives
- **WHEN** a train comes to a crossing with a car standing on the track
- **THEN** the gates close in time and the car is moved off the track as before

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

### Requirement: Riders are seen in the train
Other players SHALL NOT see the figure of somebody who rides the train, but SHALL see their name move along with it.

#### Scenario: A friend goes by
- **WHEN** a train with another player inside passes
- **THEN** their name is above the train and no figure stands on its roof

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

### Requirement: Gates stand beside the rails
Every gate of a level crossing SHALL stand clear of the rails, also as it is drawn, and a gate over both lanes SHALL reach from one edge of the street to the other.

#### Scenario: A street crosses at an angle
- **WHEN** a player looks at a crossing where the street meets the railway at an angle
- **THEN** both closed gates lie across the street, and neither covers the rails

### Requirement: A train connects the villages with Unna

A regional train SHALL run between Mühlhausen and Unna by way of Uelzen, there and back within one period of the timetable. It SHALL turn round at both ends without a jerk, and whoever stays in it SHALL keep their place. The boards SHALL name the end of its line.

#### Scenario: Ride to Unna

- **WHEN** a player gets into the train to Unna at the station Mühlhausen and stays until its second stop
- **THEN** they can get off onto the platform in Unna

#### Scenario: Stay in the train

- **WHEN** a player stays in the train while it stands in Unna
- **THEN** it leaves in the other direction and stops in Uelzen and in Mühlhausen

#### Scenario: Ask in the station hall

- **WHEN** a player enters the station of Unna
- **THEN** the board shows when the next train to Mühlhausen leaves

### Requirement: Closed gates stop vehicles

A closed gate of a level crossing SHALL stop every vehicle that a player drives towards the track, together with its trailer, and nothing SHALL be pushed through it. A vehicle that is between the gates, or under an arm that comes down, SHALL be able to leave.

#### Scenario: Drive at a closed gate

- **WHEN** a player drives at a gate that is down
- **THEN** the vehicle stops in front of it and can go on once the gate is open

#### Scenario: Caught on the track

- **WHEN** the gates close while a vehicle is between them
- **THEN** it can drive out past the gate
