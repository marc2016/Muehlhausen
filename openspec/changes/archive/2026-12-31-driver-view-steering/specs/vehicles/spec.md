## ADDED Requirements

### Requirement: Keys can steer from the driver's view

On a computer the player SHALL be able to choose in the options of the phone that the keys drive vehicles as seen from the driver: W and S or up and down SHALL drive forwards and backwards, A and D or left and right SHALL steer. The browser SHALL remember the choice. Without it the keys SHALL choose the direction on the screen. Walking and the controller of touch screens SHALL stay the same.

#### Scenario: Drive a car that points down

- **WHEN** the player has chosen it, sits in a car that points down on the screen and holds W
- **THEN** the car drives down, and with A it turns to its own left

#### Scenario: Go backwards

- **WHEN** the player holds S and A
- **THEN** the vehicle brakes and then goes backwards, with its rear or its trailer going to the left as seen by the driver

#### Scenario: In a helicopter

- **WHEN** the player holds only D in the air
- **THEN** the helicopter turns to its right on the spot

#### Scenario: On a touch screen

- **WHEN** the player opens the options on a touch screen
- **THEN** there is no such choice
