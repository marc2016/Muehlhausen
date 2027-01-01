## MODIFIED Requirements

### Requirement: Only admins

The game SHALL offer notes only to admins, and the server SHALL refuse to list, save or delete notes for whoever is neither signed in as an admin nor sends the admin code.

#### Scenario: Ordinary player

- **WHEN** a player or a moderator opens the game from the server
- **THEN** there is no button for notes

#### Scenario: Admin

- **WHEN** an admin is signed in
- **THEN** notes can be written without another code

#### Scenario: Script with the code

- **WHEN** a request for notes carries the admin code instead of a session
- **THEN** the server answers it

#### Scenario: Neither role nor code

- **WHEN** a request for notes comes from no admin and carries no code or a wrong one, or the server has no code
- **THEN** the server answers 403

#### Scenario: Many wrong codes

- **WHEN** 100 requests within 15 minutes carried a wrong code
- **THEN** the server accepts no code for up to 15 minutes, and admins who are signed in notice nothing
