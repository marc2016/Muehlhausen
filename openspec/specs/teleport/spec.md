# teleport Specification

## Purpose

Defines how admins move to another place in the village at once.

## Requirements

### Requirement: Admins teleport on a map of the village

The game SHALL put the character of an admin at the place they choose on the large map of the village and confirm with "Springen", also out of a vehicle or a house.

#### Scenario: Go to another street

- **WHEN** an admin opens the map, taps a street and taps "Springen"
- **THEN** the map closes and the character stands in that street

#### Scenario: Aim with the finger

- **WHEN** an admin slides over the map with the finger down
- **THEN** the map marks the place and names its street, and nothing happens until a button is tapped

#### Scenario: Leave a car behind

- **WHEN** an admin who sits in a car chooses a place and taps "Springen"
- **THEN** the character stands there and the car stays where it was

#### Scenario: Change of mind

- **WHEN** an admin closes the map without tapping "Springen"
- **THEN** the character stays where it is

### Requirement: Nobody gets stuck

Teleporting SHALL end at a place where the character can stand, the nearest one to the chosen place, and SHALL do nothing if there is none around.

#### Scenario: Tap a house

- **WHEN** an admin taps a house or water and then "Springen"
- **THEN** the character stands beside it

### Requirement: Only admins teleport to any place

The game SHALL offer teleporting to a place on the map only to those who are signed in as admins.

#### Scenario: Tap the large map as a player

- **WHEN** a player who is no admin taps a place on the large map
- **THEN** its street is named and the character stays where it is

### Requirement: Players teleport to their contacts

The list of contacts SHALL let every player teleport to a contact who is in the village. The player SHALL appear beside the contact, out of a vehicle or a house.

#### Scenario: Join a contact
- **WHEN** a player taps "Teleportieren" at a contact who is 600 metres away
- **THEN** the phone closes and the player stands beside the contact

#### Scenario: Out of a car
- **WHEN** a player who sits in a car teleports to a contact
- **THEN** the player stands beside the contact, and the car stays where it was
