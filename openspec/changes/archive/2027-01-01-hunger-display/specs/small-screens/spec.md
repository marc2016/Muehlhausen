## MODIFIED Requirements

### Requirement: Small screens show only what is needed all the time

On touch screens and in small windows the game SHALL show only the street with the time, the weather and the temperature, the mini map, the row of pretzels, the direction and distance of the errand, the controller, the credit of the map, the button of the phone, the button of the bag and the quick buttons all the time. No display, question or message SHALL cover the player, upright or sideways.

#### Scenario: Smallest iPhone

- **WHEN** a player holds a phone with a page of 375 by 553 pixels upright
- **THEN** the character is visible, on foot and in a vehicle

#### Scenario: Read who waits

- **WHEN** the player taps the distance of the errand
- **THEN** the name and the street of the goal appear beside it until the next tap

#### Scenario: Large window with a mouse

- **WHEN** the game runs in a large window on a computer
- **THEN** all displays and buttons are on the screen and the phone opens in the corner

### Requirement: Players show and hide displays

On small screens the options of the phone SHALL have a switch each for the mini map, the row of pretzels, the place and time, the way to the errand and the help. The game SHALL remember them in the browser.

#### Scenario: Hide the mini map

- **WHEN** a player turns the mini map off and loads the page again
- **THEN** the mini map is still hidden, and the phone still leads to the map of the village
