## ADDED Requirements

### Requirement: There are many models of cars

Besides the small car the game SHALL have city cars, estates, saloons, off-roaders, pick-ups, tradesmen's vans, convertibles, sports cars, classic cars and camper vans, each in several colours and without real brands. The player SHALL be able to drive each of them, and they SHALL differ in size, speed and handling. Everyday models SHALL be more common than convertibles, sports cars, classic cars and camper vans.

#### Scenario: Look around the village

- **WHEN** a player walks through the village
- **THEN** cars of different models are parked there and drive by, the same parked ones for all players

#### Scenario: Drive a convertible

- **WHEN** the player gets into a convertible
- **THEN** the character is seen in the open car

#### Scenario: Tow a van

- **WHEN** a tow truck puts down a van or another long car
- **THEN** it stands clear of the bed

## MODIFIED Requirements

### Requirement: Cars stand in the village

Cars SHALL stand in car parks, in front of garages and near the place where the game starts, without blocking the streets. Where a larger model has no room, a small car SHALL stand instead.

#### Scenario: Start the game

- **WHEN** a player starts the game
- **THEN** a car is only a few steps away
