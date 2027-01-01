## ADDED Requirements

### Requirement: Player drives buses

The game SHALL have buses that the player gets into like a car, one of them at a bus stop. They SHALL be slower than cars and need more room to turn.

#### Scenario: Drive a bus

- **WHEN** the player gets into the bus at the stop and drives
- **THEN** it takes wide curves and is slower than a car

### Requirement: Player drives fire engines

The game SHALL have fire engines that the player gets into like a car, one of them at the station of the volunteer fire brigade. The player SHALL be able to switch the blue lights by key and by button, and other players SHALL see them.

#### Scenario: Switch the blue lights on

- **WHEN** the player presses L or the button in a fire engine
- **THEN** its two blue lights flash in turn until they are switched off

#### Scenario: Leave with blue lights

- **WHEN** the player gets out while the blue lights are on
- **THEN** they go on flashing
