## MODIFIED Requirements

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
