# Spec Delta

## MODIFIED Requirements

### Requirement: Small screens show only what is needed all the time

On touch screens and in small windows the game SHALL show only the street with the time, the mini map, the direction and distance of the errand, the controller, the credit of the map, one button each for the bag and the to-do list, and one menu button all the time. No display, question or message SHALL cover the player, upright or sideways.

#### Scenario: Smallest iPhone

- **WHEN** a player holds a phone with a page of 375 by 553 pixels upright
- **THEN** the character is visible, on foot and in a vehicle

#### Scenario: Read who waits

- **WHEN** the player taps the distance of the errand
- **THEN** the name and the street of the goal appear beside it until the next tap

#### Scenario: Large window with a mouse

- **WHEN** the game runs in a large window on a computer
- **THEN** all displays and buttons are on the screen and there is no menu button
