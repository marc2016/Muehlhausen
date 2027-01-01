## ADDED Requirements

### Requirement: Crops grow

What is sown SHALL grow in real time: green after one day, tall after two days and ripe after three. It SHALL do so in every season and while nobody plays. The field decides whether wheat, maize or beets grow.

#### Scenario: Come back later

- **WHEN** a player sows a field and comes back three days later
- **THEN** a ripe crop stands there that can be reaped

#### Scenario: Work on a growing crop

- **WHEN** somebody ploughs, harrows or sows where a crop still grows
- **THEN** the crop stays as it is

### Requirement: The soil is kept

The server SHALL keep ploughed, harrowed, sown and reaped ground and show it to all players. Ground without a crop SHALL go back to the normal field after three days, and a crop after fourteen days.

#### Scenario: Load the game again

- **WHEN** a player has ploughed and loads the game again
- **THEN** the furrows are still there

#### Scenario: A player far away

- **WHEN** a message names ground far from the player who sends it
- **THEN** the server ignores it
