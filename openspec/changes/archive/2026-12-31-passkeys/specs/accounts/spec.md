# accounts Specification

## ADDED Requirements

### Requirement: Sign in with a passkey

Players SHALL be able to sign in with a passkey that belongs to their account, without entering a name or a password. The server SHALL accept it only from the game's own domain and only if the device checked the person.

#### Scenario: Passkey of the account

- **WHEN** a player presses "Mit Passkey anmelden" and confirms on their device
- **THEN** the game starts, and they stay signed in as with a password

#### Scenario: Unknown or removed passkey

- **WHEN** the passkey belongs to no account
- **THEN** the game says so and asks for the password

#### Scenario: Blocked account

- **WHEN** the account is blocked
- **THEN** the passkey does not let the player in either

#### Scenario: Browser without passkeys

- **WHEN** the browser does not support passkeys
- **THEN** the button is missing, and signing in with the password works as before

### Requirement: Players manage their passkeys

Players SHALL be able to add up to ten passkeys to their account with their password, see them with the device and the dates, and remove each of them.

#### Scenario: Add a passkey

- **WHEN** a player enters their password and confirms on their device
- **THEN** the passkey stands in the list and signs them in from then on

#### Scenario: Remove a passkey

- **WHEN** a player removes a passkey
- **THEN** nobody can sign in with it any more

### Requirement: Passkeys stay on the device

The server SHALL store only the public half of a passkey.

#### Scenario: Look into the database

- **WHEN** somebody reads the database
- **THEN** they find nothing with which they could sign in with a passkey
