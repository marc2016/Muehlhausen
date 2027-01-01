## ADDED Requirements

### Requirement: Player drives go-karts

The game SHALL have go-karts that the player gets into like a car and stays visible in. They SHALL turn more tightly than a car and SHALL be slow on open ground.

#### Scenario: Drive a go-kart

- **WHEN** the player gets into a go-kart and drives
- **THEN** the character sits in it with a helmet on

### Requirement: Tow trucks take cars away

The game SHALL have tow trucks that pull a car, a patrol car or a go-kart from behind onto their bed, by key and by button, carry it and put it down elsewhere. The truck SHALL stand still meanwhile, and the action SHALL be offered only where the bed and the car have room.

#### Scenario: Load a car

- **WHEN** the player backs up to a parked car, stops and presses F or the button
- **THEN** the bed comes down, a rope pulls the car up, and the bed goes back with the car on it

#### Scenario: Put a car down

- **WHEN** the player stops elsewhere with a loaded car and presses F or the button
- **THEN** the car stands on the ground behind the truck and can be driven again

#### Scenario: No room

- **WHEN** a wall is between the truck and the car
- **THEN** loading is not offered
