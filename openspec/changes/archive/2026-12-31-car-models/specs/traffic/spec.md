## MODIFIED Requirements

### Requirement: Villagers drive through the village

Near the player villagers SHALL drive cars along the streets on the right-hand side, fewer at night. They SHALL drive around parked vehicles and stop for red lights, for trains and for each other. They SHALL appear and disappear only out of sight.

#### Scenario: A car is parked on the street

- **WHEN** a car comes up to a parked one and nobody comes the other way
- **THEN** it drives around it

#### Scenario: Cars from both sides

- **WHEN** a long car waits in front of a parked one while another comes the other way
- **THEN** the other one goes first, and then the long car drives around the parked one
