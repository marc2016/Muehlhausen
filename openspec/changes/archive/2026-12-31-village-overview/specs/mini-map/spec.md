## ADDED Requirements

### Requirement: Mini map opens a map of the village

A tap on the mini map SHALL open a map of the whole village that marks the player, names the street at a touched place and fits on the screen. The mini map SHALL show that it can be opened.

#### Scenario: Look at the whole village

- **WHEN** a player taps the mini map
- **THEN** the whole village is visible with a mark where the player is

#### Scenario: Find a street

- **WHEN** a player touches a street on the large map
- **THEN** its name is shown

#### Scenario: Go on playing

- **WHEN** a player closes the large map
- **THEN** the character stands where it stood before

### Requirement: Mini map covers no other display

The mini map SHALL NOT cover other displays, on desktops and on phones.

#### Scenario: Play on a phone

- **WHEN** a player holds a phone upright or sideways
- **THEN** the mini map, the place, the help and the credit are all fully visible

## REMOVED Requirements

### Requirement: Mini map leaves room

**Reason**: The mini map is now a button, so a touch on it cannot make the character walk any more.
**Migration**: Start walking anywhere else on the screen. That it covers nothing is now its own requirement.
