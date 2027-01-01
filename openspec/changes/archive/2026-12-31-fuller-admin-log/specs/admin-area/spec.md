## MODIFIED Requirements

### Requirement: Log

The server SHALL keep for 180 days which admin or moderator changed what and when it started, and for 30 days what players did with their accounts and when and how long they were in the village. It SHALL show this to admins only, who can filter it by kind and search it for a nickname. It SHALL NOT contain chat messages or mail addresses. After an account is deleted, the log SHALL no longer name it, and what its player did SHALL be gone.

#### Scenario: Player blocked

- **WHEN** a moderator blocks a player
- **THEN** the log names the moderator, the player and the time

#### Scenario: Visit

- **WHEN** a player is in the village for 25 minutes and loses the connection for a moment meanwhile
- **THEN** the log has one entry that names the player, when they came and the 25 minutes

#### Scenario: Somebody guesses a password

- **WHEN** a wrong password is entered for an account until the server refuses further tries
- **THEN** the log says once for which account

#### Scenario: Search

- **WHEN** an admin chooses the accounts and enters a part of a nickname
- **THEN** only entries on accounts with this nickname appear
