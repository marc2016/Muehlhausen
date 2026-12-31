## MODIFIED Requirements

### Requirement: Touch screens show a controller

On touch screens the game SHALL show a half transparent controller over the playing field, with a joystick at the bottom left and the buttons A, B, L1, L2, R1 and R2. It SHALL also be there inside houses, SHALL NOT be shown for mouse and keyboard, and SHALL NOT cover the mini map, the bag, the errand or the menu button.

#### Scenario: Turn the phone

- **WHEN** the player turns the phone from upright to sideways
- **THEN** all buttons are in view and none lies on another display

#### Scenario: Play with a mouse

- **WHEN** the game runs on a computer without a touch screen
- **THEN** no controller is shown

### Requirement: Buttons say what they do

Each button SHALL name what it does at the moment and SHALL be invisible, without moving the others, when it does nothing. Several SHALL work at once, together with the joystick, without zooming.

#### Scenario: Honk while driving

- **WHEN** the player steers with the joystick, holds R2 and presses R1
- **THEN** the car goes on driving and honks

#### Scenario: Answer at a door

- **WHEN** a villager asks for help
- **THEN** A accepts and B declines
