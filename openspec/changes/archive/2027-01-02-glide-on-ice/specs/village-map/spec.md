## MODIFIED Requirements

### Requirement: The lake freezes in winter

In winter the lake SHALL be covered with ice on which people can walk. Cars and other vehicles SHALL stay off it, and nobody can fish there. A player on foot SHALL glide on a little on the ice after stopping and when changing direction, further after sprinting, and SHALL NOT get faster than on land.

#### Scenario: Step onto the ice

- **WHEN** it is winter and the player walks from the shore onto the lake
- **THEN** they walk on the ice

#### Scenario: Drive towards the ice

- **WHEN** it is winter and the player drives a car towards the lake
- **THEN** the car stops at the shore

#### Scenario: Summer

- **WHEN** it is not winter
- **THEN** the lake is open water that nobody can walk on

#### Scenario: Stop on the ice

- **WHEN** the player walks on the ice and lets go
- **THEN** the character glides on for a few metres with still legs and then stands

#### Scenario: Turn on the ice

- **WHEN** the player walks on the ice and turns to another direction
- **THEN** the character drifts on for a moment before it goes the new way

#### Scenario: Stop on land

- **WHEN** the player walks on land and lets go
- **THEN** the character stops at once
