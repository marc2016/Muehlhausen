# calling-vehicles Specification

## Purpose

Defines which vehicles players can call with their phone and how they come.

## Requirements

### Requirement: Players call vehicles

In the app "Rufen" of the phone players SHALL be able to call an estate car, a small car, a tractor, a tow truck and a helicopter. The app SHALL say how long each takes. Calling SHALL cost nothing. There SHALL be one call at a time: until the vehicle is in view, the player can call it off or call another one instead.

#### Scenario: Call a small car
- **WHEN** a player taps "Rufen" beside the small car
- **THEN** the app says that it is on its way and counts the seconds

#### Scenario: Change of mind
- **WHEN** a player has called a car that is not in view yet and calls a tractor
- **THEN** the tractor comes and the car does not

#### Scenario: Nothing is free
- **WHEN** all helicopters are in use
- **THEN** the app says so and offers no button to call one

### Requirement: A villager brings the vehicle

A called vehicle on wheels SHALL come along the streets from out of view to the street nearest to where the player is, also into a dead end. It SHALL stop for people, other cars, red lights and trains, and park at the side. The driver SHALL get out and walk on. The player SHALL hear of it, and the app SHALL lead to the vehicle.

#### Scenario: Player beside a street
- **WHEN** the waiting time is over
- **THEN** the vehicle stands at the side of the street near the player, and the player can get in

#### Scenario: Player on a field
- **WHEN** a player far from the streets calls a car
- **THEN** it stops at the nearest street, and "Hin" leads the player there

#### Scenario: The player has walked on
- **WHEN** the player goes elsewhere before the vehicle has set out
- **THEN** it comes to where the player is by then

### Requirement: The helicopter lands nearby

A called helicopter SHALL fly in from out of view and land on free ground near the player that is no street. If there is none, the app SHALL say so and send none.

#### Scenario: On a meadow
- **WHEN** a player on a meadow calls the helicopter
- **THEN** it lands a few steps away, and its pilot gets out

### Requirement: The tow truck brings the last car

If the car that the player drove last stands somewhere out of view, the called tow truck SHALL bring it on its bed, put it down and drive on. Without room to put it down, or without such a car, the truck SHALL be left to the player.

#### Scenario: Car left at the other end of the village
- **WHEN** a player calls the tow truck far away from their last car
- **THEN** the truck puts this car down near the player and drives away

### Requirement: The next bus

The app SHALL say in how many minutes the next bus comes to the nearest stop, which line it is and where it goes, and lead there.

#### Scenario: Go by bus
- **WHEN** a player taps "Hin" beside the bus
- **THEN** the way to the nearest stop is shown
