## MODIFIED Requirements

### Requirement: Obstacles stop cars

Buildings, fences, trees, water and the edge of the map SHALL stop a car, and so SHALL vehicles that cannot be pushed aside. The player SHALL always be able to drive away again.

#### Scenario: Hit a house

- **WHEN** a car drives against a house
- **THEN** it stops there and can go back

## ADDED Requirements

### Requirement: Vehicles push others aside

A vehicle that the player drives SHALL push other vehicles in its way, parked or driven by a villager, more slowly the heavier they are. None SHALL be pushed into an obstacle or through another vehicle. Bicycles and skateboards SHALL NOT push anything.

#### Scenario: A parked car is in the way

- **WHEN** the player drives a car slowly against a parked car
- **THEN** the parked car slides away in front of it, and turns if it is hit at a corner

#### Scenario: A wall behind it

- **WHEN** the pushed car reaches a wall
- **THEN** both stop, and the player can drive back
