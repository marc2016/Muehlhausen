## ADDED Requirements

### Requirement: Players teleport to their contacts

The list of contacts SHALL let every player teleport to a contact who is in the village. The player SHALL appear beside the contact, out of a vehicle or a house.

#### Scenario: Join a contact

- **WHEN** a player taps "Teleportieren" at a contact who is 600 metres away
- **THEN** the phone closes and the player stands beside the contact

#### Scenario: Out of a car

- **WHEN** a player who sits in a car teleports to a contact
- **THEN** the player stands beside the contact, and the car stays where it was

## MODIFIED Requirements

### Requirement: Only admins teleport to any place

The game SHALL offer teleporting to a place on the map only to those who are signed in as admins.

#### Scenario: Tap the large map as a player

- **WHEN** a player who is no admin taps a place on the large map
- **THEN** its street is named and the character stays where it is

## RENAMED Requirements

- FROM: `### Requirement: Players cannot teleport`
- TO: `### Requirement: Only admins teleport to any place`
