## MODIFIED Requirements

### Requirement: Move to another device

Signing in on another device SHALL bring the same game there. A game with a secret code from before there were accounts SHALL still be loadable into an account.

#### Scenario: Other device

- **WHEN** a player signs in on another device
- **THEN** the game goes on where it was saved last

#### Scenario: Old code

- **WHEN** a player enters the code of an old saved game in the account on the phone
- **THEN** that game replaces the present one of the account

#### Scenario: Unknown code

- **WHEN** the code does not belong to a saved game
- **THEN** the game says so and the current game stays as it is
