## MODIFIED Requirements

### Requirement: Joystick moves the player

The joystick SHALL move the character, light vehicles such as bicycles, and helicopters in the direction it is pushed, faster the further it is pushed, and SHALL stop doing so when the finger is lifted. In motor vehicles and boats it SHALL only steer.

#### Scenario: Walk

- **WHEN** the player pushes the joystick to the right
- **THEN** the character walks to the right until the finger is lifted

#### Scenario: Only the joystick in a car

- **WHEN** the player sits in a standing car and pushes the joystick in any direction
- **THEN** the car stays where it is

### Requirement: Pedals drive

In a vehicle R2 SHALL accelerate and R1 SHALL brake and then go backwards, with the joystick steering. On bicycles and skateboards R1 SHALL only brake. Without a pedal a motor vehicle SHALL roll to a stop and SHALL still be steered meanwhile.

#### Scenario: Accelerate without the joystick

- **WHEN** the player holds only R2
- **THEN** the vehicle drives straight on

#### Scenario: Brake

- **WHEN** the player holds R1 in a moving car
- **THEN** it brakes and then goes backwards

#### Scenario: Let go of the gas

- **WHEN** the player lets go of R2 and holds the joystick to one side
- **THEN** the car turns there while it rolls to a stop

### Requirement: Buttons say what they do

Each button SHALL name what it does at the moment and SHALL be invisible, without moving the others, when it does nothing. Several SHALL work at once, together with the joystick, without zooming.

#### Scenario: Honk while driving

- **WHEN** the player steers with the joystick, holds R2 and presses L2
- **THEN** the car goes on driving and honks

#### Scenario: Answer at a door

- **WHEN** a villager asks for help
- **THEN** A accepts and B declines
