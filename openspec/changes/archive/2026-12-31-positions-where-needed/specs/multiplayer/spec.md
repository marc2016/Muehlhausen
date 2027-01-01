## ADDED Requirements

### Requirement: What happens far away is told less often

The server SHALL tell a player at once, within a tenth of a second, when another player comes, leaves, or changes within 500 metres of them. Changes of players further away SHALL reach them within about a second.

#### Scenario: Two players at opposite ends of the village

- **WHEN** one of them walks
- **THEN** the other gets the new place about once a second

#### Scenario: Two players next to each other

- **WHEN** one of them walks
- **THEN** the other gets every step as before
