# traffic Specification

## Purpose

Defines the cars that villagers drive, when they stop and how the player can have one.

## Requirements

### Requirement: Villagers drive through the village
Near the player villagers SHALL drive cars along the streets on the right-hand side, as many as fit the time of day: most in the morning and in the afternoon, and none in the middle of the night. They SHALL drive around parked vehicles and stop for red lights, for trains and for each other. They SHALL appear and disappear only out of sight.

#### Scenario: A car is parked on the street
- **WHEN** a car comes up to a parked one and nobody comes the other way
- **THEN** it drives around it

#### Scenario: Cars from both sides
- **WHEN** a long car waits in front of a parked one while another comes the other way
- **THEN** the other one goes first, and then the long car drives around the parked one

#### Scenario: Three in the morning
- **WHEN** the player stands at a street at three in the morning
- **THEN** no car of a villager comes past except buses

### Requirement: Cars stop for people
Cars SHALL stop for people and animals in their way without touching them, and SHALL wait as long as a player stands on the street in front of them.

#### Scenario: The player stands on the street
- **WHEN** the player stands on the street and a car comes
- **THEN** it stops a few steps in front of the player and goes on once the street is free

### Requirement: The player can have a car that somebody drives
At a car that a villager drives the player SHALL be able to get in. The driver SHALL be asked, stop, get out and walk on by themselves; then the player gets in.

#### Scenario: Asking for a car
- **WHEN** the player presses the button to get in beside such a car
- **THEN** both exchange a friendly word, the driver gets out beside it, and the player sits in the car

#### Scenario: The player walks away
- **WHEN** the player has left before the driver is out
- **THEN** the car stays parked and can be taken later

#### Scenario: Others see it
- **WHEN** a player drives such a car
- **THEN** the other players see that player in it

### Requirement: Cars and the winter service get along
In winter cars SHALL drive around the vehicles that clear the streets, or wait for them. Those vehicles SHALL let cars in their way go first for a few seconds, and SHALL stop for a whistle nearby, except at a level crossing.

#### Scenario: They meet at a junction
- **WHEN** a car stands in the way of a snow plough
- **THEN** the plough waits for some seconds, so that the car can drive on

#### Scenario: Whistle at a plough
- **WHEN** the player whistles near a snow plough
- **THEN** it stands for a few seconds, then goes on and catches up with its timetable

### Requirement: The player can have what drives by timetable
At a snow plough, the parcel van or the postman's bicycle the player SHALL be able to get in or on in the same friendly way, also while its driver is at a door. Meanwhile it SHALL be missing from its round for all players, and five minutes after it was left its driver SHALL come on foot from out of view and drive on. Trains SHALL NOT be lent.

#### Scenario: Borrow the parcel van
- **WHEN** the player asks beside the van
- **THEN** it stands, the driver gets out in work clothes and walks on, and the player drives the van

#### Scenario: Leave it somewhere
- **WHEN** the player has left a borrowed vehicle for more than five minutes
- **THEN** its driver walks to it from out of view, gets in and drives on, and it is back on its round once out of view

### Requirement: Jams dissolve
When something has kept cars waiting for some time, a passer-by SHALL come, say so and drive it away. Nobody SHALL take it while the player stands beside it.

#### Scenario: A car left across the street
- **WHEN** the player leaves a car so that nobody gets past, and walks away
- **THEN** after some seconds a passer-by walks to it and drives it away, and the others go on

### Requirement: Villagers respect closed streets
Cars, buses, passers-by and the winter service SHALL NOT go through a place where a street is closed. The winter service SHALL turn round in front of it.

#### Scenario: A plough comes to a closed street
- **WHEN** a snow plough reaches the end of a closed street in winter
- **THEN** it turns round in front of the closure and clears the other lane

### Requirement: Cars get around what blocks their lane
Where a burst pipe, a parked vehicle or other work blocks a lane, cars SHALL drive around it as soon as nobody comes the other way, and until then SHALL wait so far away that they can steer around it. Whoever stands too near SHALL go back first, and those behind make room. Whoever has begun to swing out and then waits for somebody who waits for them SHALL go back into their lane. Who is on the other lane already SHALL go first. The post, craftspeople, sweepers and the winter service SHALL get around such a hole, too. Cars SHALL NOT set out right in front of it.

#### Scenario: Burst pipe with oncoming traffic
- **WHEN** cars come to a burst pipe from both sides
- **THEN** those on its side wait some way in front of it, drive around it once the other lane is free, and no queue stays there

#### Scenario: A pipe bursts right in front of a car
- **WHEN** a car stands so near to the hole that it cannot steer around it
- **THEN** it goes back a bit and then drives around it

#### Scenario: Somebody comes while a car swings out
- **WHEN** a car has stopped half in the other lane beside a burst pipe and others keep coming there
- **THEN** it goes back into its lane, lets them pass and drives around the hole at the next gap

### Requirement: Cars turn round where a street is closed
Cars SHALL follow a wide street up to a closure and turn round in front of it. They SHALL NOT turn round at a traffic island on the way.

#### Scenario: Heerener Straße to the north
- **WHEN** a car has passed the island at the Bruchstraße to the north
- **THEN** it drives on instead of going around the island and back

### Requirement: Long vehicles get out of tight bends
A vehicle that stands askew in a bend, with hardly any room to something beside the street, SHALL drive on after some seconds if there is room straight ahead. It SHALL NOT do so when another vehicle stands in front of it on its lane.

#### Scenario: A carriage in a tight bend
- **WHEN** a carriage comes to a stand in a bend because its tail would touch something beside the street
- **THEN** it drives on after some seconds, and no queue stays behind it

### Requirement: Streets can be one-way
All who drive through the village by themselves SHALL drive one-way streets in their direction only: cars, buses, taxis, the post, sweepers and the winter service. Navigation by car SHALL prefer a way that keeps to them. Players may drive as they like.

#### Scenario: Island in the Heerener Straße
- **WHEN** cars pass the island at the Bruchstraße
- **THEN** in the western arm they only drive south and in the eastern one only north

### Requirement: Traffic on the ring of Unna

Cars of villagers SHALL drive on the ring of Unna against the clock only, some on the right-hand lane and some on the left-hand one. They SHALL drive through the tunnel, and SHALL NOT stop for anybody on the square above it. The navigation SHALL lead along the ring in its direction only.

#### Scenario: Watch the ring

- **WHEN** the player stands beside the Ostring for a while
- **THEN** all cars on it drive to the north, on both lanes

#### Scenario: Stand above the tunnel

- **WHEN** the player stands on the square above the tunnel and cars drive below
- **THEN** the cars disappear at one end, drive on without stopping, and come out at the other
