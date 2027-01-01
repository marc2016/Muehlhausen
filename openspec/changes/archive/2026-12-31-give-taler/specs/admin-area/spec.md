## ADDED Requirements

### Requirement: Give Taler

Admins SHALL be able to give a player between 1 and 10,000 Taler at once, from the admin menu of the game and from the admin area. Moderators and players SHALL NOT be able to. The log SHALL say who gave how many to whom.

#### Scenario: From the admin menu

- **WHEN** an admin chooses Anna and 50 Taler in the admin menu
- **THEN** Anna has 50 Taler more, and the log names the admin, Anna and the 50 Taler

#### Scenario: Moderator

- **WHEN** a moderator asks the server to give Taler
- **THEN** it refuses
