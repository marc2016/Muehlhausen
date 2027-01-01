# Spec Delta

## MODIFIED Requirements

### Requirement: Players see the vehicles of others

The game SHALL show another player who drives in the vehicle they took, with its direction and its trailer, and with that player's clothes where the driver can be seen. While somebody else drives a vehicle, a player SHALL NOT be able to drive it.

#### Scenario: Another player drives a tractor

- **WHEN** a player gets into a tractor with a trailer and drives away
- **THEN** the others see this tractor and its trailer drive the same way, and it is no longer at its first place

#### Scenario: Another player gets out

- **WHEN** the driver gets out or leaves the game
- **THEN** the vehicle stays where it stopped, and others can get in

#### Scenario: Both take the same vehicle

- **WHEN** two players get into the same vehicle at the same moment
- **THEN** both can drive on, and each sees the other on foot

## ADDED Requirements

### Requirement: Two players ride in one vehicle

The game SHALL let a player on foot get in beside another player who drives, by the same key and button as for getting in, when the vehicle stands or rolls slowly, has a second seat and that seat is free. Whoever rides along SHALL move with the vehicle and SHALL NOT be able to steer it. All players SHALL see both people in the vehicle, each in their own clothes.

#### Scenario: Ride along

- **WHEN** a player stands beside a car in which another player sits, and presses E or the button "Mitfahren"
- **THEN** both sit in the car, and when the driver drives away, the other comes along

#### Scenario: Only one seat

- **WHEN** another player sits on a bicycle or in a go-kart
- **THEN** nobody can get in with them

#### Scenario: Seat is taken

- **WHEN** a third player stands beside a car with two players
- **THEN** they are not offered to get in

### Requirement: Whoever rides along gets out again

Whoever rides along SHALL be able to get out as soon as the vehicle is slow, and after three seconds at the latest even if it is not, but never in the air. They SHALL get out as well when the driver gets out, leaves the game or is no longer connected, and SHALL never end up inside an obstacle.

#### Scenario: Driver gets out

- **WHEN** the driver gets out
- **THEN** the other player stands beside the vehicle too, and can now drive it

#### Scenario: Driver leaves the game

- **WHEN** the driver closes the game or the connection is lost
- **THEN** the other player stands beside the vehicle and can walk on

#### Scenario: Driver does not stop

- **WHEN** a player wants to get out and the driver drives on
- **THEN** the player stands beside the road three seconds later
