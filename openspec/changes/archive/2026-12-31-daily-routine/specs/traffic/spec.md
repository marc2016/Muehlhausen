## MODIFIED Requirements

### Requirement: Villagers drive through the village

Near the player villagers SHALL drive cars along the streets on the right-hand side, as many as fit the time of day: most in the morning and in the afternoon, and none in the middle of the night. They SHALL drive around parked vehicles and stop for red lights, for trains and for each other. They SHALL appear and disappear only out of sight.

#### Scenario: A car is parked on the street

- **WHEN** a car comes up to a parked one and nobody comes the other way
- **THEN** it drives around it

#### Scenario: Cars from both sides

- **WHEN** a long car waits in front of a parked one while another comes the other way
- **THEN** the other one goes first, and then the long car drives around the parked one

#### Scenario: Three in the morning

- **WHEN** the player stands at a street at three in the morning
- **THEN** no car of a villager comes past except buses
