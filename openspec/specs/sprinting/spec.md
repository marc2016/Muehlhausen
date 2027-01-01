# sprinting Specification

## Purpose

Defines how players sprint on foot and how much stamina that takes.

## Requirements

### Requirement: Player sprints on foot

On foot the player SHALL move faster while Shift or, on touch screens, R2 is held, outside and inside houses. After a short tap on R2 the sprint SHALL go on until the player stops, taps again or has no stamina left.

#### Scenario: Sprint with the keyboard

- **WHEN** the player walks and holds Shift
- **THEN** the character moves faster until the key is let go

#### Scenario: Tap to sprint

- **WHEN** the player holds the joystick and taps R2
- **THEN** the character sprints until the joystick is let go

### Requirement: Sprinting takes stamina

Sprinting SHALL use up stamina, which SHALL come back while the player does not sprint. Without stamina the character SHALL walk until part of it is back.

#### Scenario: Out of breath

- **WHEN** the player sprints until the stamina is used up
- **THEN** the character goes on at walking pace, and can sprint again after a short rest

### Requirement: A bar shows the stamina

While stamina is missing the game SHALL show a bar above the character, and SHALL hide it when all of it is back. The bar SHALL tell when the player is out of breath.

#### Scenario: Rested

- **WHEN** the player has rested long enough
- **THEN** no bar is shown

### Requirement: Hungry players sprint half as long

While the character is hungry, sprinting SHALL use up the stamina twice as fast.

#### Scenario: Sprint while hungry

- **WHEN** a hungry player sprints
- **THEN** the character is out of breath after half the time
