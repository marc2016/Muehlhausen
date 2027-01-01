## ADDED Requirements

### Requirement: Attempts of others do not shut a player out

The server SHALL accept ten wrong passwords for an account within 15 minutes and SHALL count them apart for browsers in which somebody has signed in to it before, for whoever is signed in, and for all others.

#### Scenario: Somebody guesses

- **WHEN** ten wrong passwords for an account come from an unknown browser
- **THEN** unknown browsers have to wait, and the player can still sign in with a browser used before

#### Scenario: Guessing in a known browser

- **WHEN** ten wrong passwords come from browsers used before
- **THEN** these have to wait as well

## MODIFIED Requirements

### Requirement: The first admin

Whoever is signed in and enters the server's admin code SHALL become an admin.

#### Scenario: Right code

- **WHEN** a player opens the game with `#admin` at the end of its address, signs in and enters the code
- **THEN** they are an admin from then on, on every device

#### Scenario: Wrong or missing code

- **WHEN** the code is wrong, or the server has none
- **THEN** the server refuses, and after ten wrong codes of an account it accepts none from this account for 15 minutes
