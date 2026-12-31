# saved-games Specification

## Purpose

Defines what the game keeps between visits and how players take it to another device.

## Requirements

### Requirement: Game goes on where it stopped
The game SHALL keep the player's place, finds and errands without an account, also when the server is not reachable.

#### Scenario: Come back
- **WHEN** a player closes the game and opens it again in the same browser
- **THEN** the player stands where they were, with the same bag and the same errand

#### Scenario: Damaged saved game
- **WHEN** the saved game cannot be read
- **THEN** the game starts from the beginning instead of failing

### Requirement: Move to another device
The bag SHALL show a secret code, and entering it in another browser SHALL load the same game there.

#### Scenario: Enter a code
- **WHEN** a player enters the code of a saved game on another device
- **THEN** that game is loaded, and further progress is saved under the same code

#### Scenario: Unknown code
- **WHEN** the code does not belong to a saved game
- **THEN** the game says so and the current game stays as it is

### Requirement: Server keeps saved games safely
The server SHALL store saved games in a PostgreSQL database so that they survive a restart, SHALL NOT store or log the codes, and SHALL limit the size and number of saved games.

#### Scenario: Server restarts
- **WHEN** the server and its database are restarted with the same volume
- **THEN** all saved games are still there

#### Scenario: Too large
- **WHEN** a client sends a saved game above the limit, something that is not a JSON object or a malformed code
- **THEN** the server refuses it and stores nothing
