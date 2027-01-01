# multiplayer Specification

## ADDED Requirements

### Requirement: The game notices why it is alone

The game SHALL treat a connection as lost when nothing arrives for longer than two time messages of the server. It SHALL tell the player in words when the village is full and when they have to sign in again.

#### Scenario: Silent connection

- **WHEN** nothing arrives for 45 seconds although the connection was not closed
- **THEN** the display says "Offline", the other players disappear, and the game connects anew

#### Scenario: Village is full

- **WHEN** the server turns a player away because all places are taken
- **THEN** a message says so, the game goes on alone, and the player joins as soon as there is room

#### Scenario: No longer signed in

- **WHEN** the server refuses the connection because the player is no longer signed in
- **THEN** the sign-in appears and says why, and the game does not go on trying
