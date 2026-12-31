# jumping Specification

## Purpose

Defines how players jump on foot, outside and in houses, and how others notice it.

## Requirements

### Requirement: Player jumps on foot

On foot the player SHALL be able to jump with the space bar, and with the button B on touch screens, standing or walking, outside and inside houses. In a vehicle, on a bench and while a villager waits for an answer on touch screens, B and the space bar SHALL keep their other meaning or do nothing.

#### Scenario: Jump on the spot

- **WHEN** the player stands and presses the space bar
- **THEN** the character jumps up and lands at the same place

#### Scenario: Jump while walking

- **WHEN** the player walks to the right and jumps
- **THEN** the character moves on to the right in the air

#### Scenario: Jump in a house

- **WHEN** the player is inside a house and presses B or the space bar
- **THEN** the character jumps

### Requirement: Obstacles stop a jump

Whatever stops a walking character SHALL also stop it in the air, so that a jump never ends where nobody can walk.

#### Scenario: Jump against a fence

- **WHEN** the player jumps towards a fence
- **THEN** the character lands in front of it

### Requirement: Others see the jump

Other players SHALL see a player jump, each jump once.

#### Scenario: Two jumps in a row

- **WHEN** a player jumps twice as fast as possible
- **THEN** the others see two jumps

### Requirement: Landing is heard

The landing SHALL sound like the ground the character lands on, and no steps SHALL be heard in the air.

#### Scenario: Land on grass

- **WHEN** the character lands on grass
- **THEN** a step on grass is heard, louder than while walking
