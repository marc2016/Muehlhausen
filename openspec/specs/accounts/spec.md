# accounts Specification

## Purpose

Defines how players register and sign in, which roles there are and what each may do.

## Requirements

### Requirement: Sign in before the game
On a server the game SHALL let players in only after they registered or signed in with a name and a password, and SHALL keep them signed in for 90 days after their last visit.

#### Scenario: New player
- **WHEN** somebody registers with a free name and a password of at least 8 characters
- **THEN** the game starts, and on the next visit they need not sign in again

#### Scenario: Name taken
- **WHEN** somebody registers with a name that exists, also in other capitals
- **THEN** the game says so and no account is made

#### Scenario: Wrong password
- **WHEN** the name or the password is wrong
- **THEN** the game says so without telling which of them, and after ten wrong passwords for an account the server accepts none for 15 minutes

#### Scenario: No server
- **WHEN** the game finds no server, as in the preview
- **THEN** it starts without asking for a sign-in

### Requirement: Players manage their own account
The game SHALL let players sign out, change their password and delete their account, and SHALL say before registering what is stored.

#### Scenario: Change the password
- **WHEN** a player enters the old and a new password
- **THEN** the new one counts, and all other devices are signed out

#### Scenario: Delete the account
- **WHEN** a player confirms the deletion with the password
- **THEN** the account and its saved game are gone, from the server and from this browser

### Requirement: Roles
Every account SHALL have the role player, moderator or admin, and the server SHALL check it for each request. New accounts are players. Moderators SHALL be able to list accounts and block players; admins SHALL also be able to block moderators and other admins, give roles, set a new random password, delete accounts and stop or allow registering. Nobody SHALL be able to do this to their own account.

#### Scenario: Block a player
- **WHEN** a moderator blocks a player who is in the village
- **THEN** that player has to leave at once and cannot sign in until the block is lifted

#### Scenario: Forgotten password
- **WHEN** an admin sets a new password for a player
- **THEN** it is shown once, and the player can sign in with it

#### Scenario: Beyond the role
- **WHEN** a moderator tries to give a role or to block an admin
- **THEN** the server refuses with 403

#### Scenario: Registering stopped
- **WHEN** an admin stops new accounts
- **THEN** nobody can register, and existing players can still sign in

### Requirement: The first admin
Whoever is signed in and enters the server's admin code SHALL become an admin.

#### Scenario: Right code
- **WHEN** a player opens the game with `#admin` at the end of its address, signs in and enters the code
- **THEN** they are an admin from then on, on every device

#### Scenario: Wrong or missing code
- **WHEN** the code is wrong, or the server has none
- **THEN** the server refuses, and after ten wrong codes it accepts none for 15 minutes

### Requirement: Secrets stay secret
The server SHALL store passwords and sessions only as hashes, and pages of other sites SHALL NOT be able to act for a player.

#### Scenario: Look into the database
- **WHEN** somebody reads the database
- **THEN** they find no password and nothing with which they could sign in
