## ADDED Requirements

### Requirement: A driving aid helps to stay on the street

The game SHALL offer a driving aid that is on unless the player switches it off in the options, and SHALL keep the choice in the browser. With it, a motor vehicle on a street whose driver steers roughly along the street SHALL follow the direction of the street and be turned a little towards its middle; steering across the street SHALL stay free. Light vehicles, what is pushed on foot, boats, sleds and what flies SHALL not be led.

#### Scenario: One key along a slanted street

- **WHEN** the player holds one arrow key in a car on a street that runs twenty degrees off that direction
- **THEN** the car follows the street

#### Scenario: Turning off at a junction

- **WHEN** the player steers across the street
- **THEN** the car turns there as without the aid

### Requirement: The driving aid calms the vehicle

With the driving aid, small corrections SHALL turn a vehicle more slowly than large ones, motor vehicles SHALL go slower in the streets of the village than on main roads, where they reach their top speed, and the view SHALL look ahead of a fast vehicle in the direction it goes.

#### Scenario: Through the village and onto the main road

- **WHEN** the player drives a car at full gas through a street of the village and then onto the main road
- **THEN** it goes at about two thirds of its top speed in the village and at its top speed on the main road

#### Scenario: Seeing the way

- **WHEN** a car goes fast
- **THEN** more of the map is seen in front of it than behind it

### Requirement: The joystick can steer like a wheel

On touch screens the options SHALL offer that the joystick steers motor vehicles to the left and right of the driver, whatever the view shows, while R2 and R1 stay gas and brake. It SHALL be off at first.

#### Scenario: Wheel on a tablet

- **WHEN** the player has chosen it, holds R2 and pushes the joystick to the right
- **THEN** the car turns to the right of its driver
