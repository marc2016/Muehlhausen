## MODIFIED Requirements

### Requirement: Sign in before the game

On a server the game SHALL let players in only after they registered with a mail address, a nickname and a password, or signed in with the address or the nickname and the password, and SHALL keep them signed in for 90 days after their last visit. Whoever has an account without an address SHALL enter one before the game starts.

#### Scenario: New player

- **WHEN** somebody registers with a mail address, a free nickname and a password of at least 8 characters
- **THEN** the game starts, and on the next visit they need not sign in again

#### Scenario: No address

- **WHEN** somebody registers without a mail address
- **THEN** no account is made

#### Scenario: Account from before

- **WHEN** a player whose account has no address opens the game
- **THEN** the game asks for one, and then starts with the saved game

#### Scenario: Name taken

- **WHEN** somebody registers with a nickname that exists, also in other capitals
- **THEN** the game says so and no account is made

#### Scenario: Wrong password

- **WHEN** the name or the password is wrong
- **THEN** the game says so without telling which of them, and after ten wrong passwords for an account the server accepts none for 15 minutes

#### Scenario: No server

- **WHEN** the game finds no server, as in the preview
- **THEN** it starts without asking for a sign-in

### Requirement: Roles

Every account SHALL have the role player, moderator or admin, and the server SHALL check it for each request. New accounts are players. Moderators SHALL be able to list accounts, find them by name, role and state, and block players; admins SHALL also be able to block moderators and other admins, give roles, change names, sign players out, send a link for a new password, set a new random password, delete accounts and stop or allow registering. Nobody SHALL be able to do this to their own account.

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
