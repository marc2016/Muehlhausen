## MODIFIED Requirements

### Requirement: Player gets into cars

The game SHALL let a player on foot get into any car within reach, by key and by a button on the screen. The button SHALL be shown only when there is something to do; on touch screens it is part of the controller and SHALL be dimmed instead.

#### Scenario: Get in

- **WHEN** the player stands beside a parked car and presses E or the button
- **THEN** the character sits in the car and the keys, the finger or the controller now drive it

#### Scenario: No car near

- **WHEN** no car is within reach
- **THEN** no button to get in is shown, or on touch screens it is dimmed
