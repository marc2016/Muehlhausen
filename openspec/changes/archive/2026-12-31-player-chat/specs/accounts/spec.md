# accounts Specification Delta

## MODIFIED Requirements

### Requirement: Roles

Every account SHALL have the role player, moderator or admin, and the server SHALL check it for each request. New accounts are players. Moderators SHALL be able to list accounts, find them by name, role and state, and block and mute players; admins SHALL also be able to block and mute moderators and other admins, give roles, change names, sign players out, send a link for a new password, set a new random password, delete accounts and stop or allow registering. Nobody SHALL be able to do this to their own account.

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

#### Scenario: Improper name

- **WHEN** an admin gives a player another free name
- **THEN** the player signs in with the new name and keeps the game
