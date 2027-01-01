## ADDED Requirements

### Requirement: Players have their names above them

On the map the game SHALL show the nickname of every player in view above their figure or vehicle, the own one included. The names SHALL keep their size at every zoom, SHALL NOT be covered by night or weather, and SHALL NOT cover each other. The server SHALL NOT tell players the mail address of others.

#### Scenario: Another player walks by

- **WHEN** a player sees another one on the map
- **THEN** the nickname of the other is above that figure and moves with it

#### Scenario: Another player drives

- **WHEN** the other gets into a vehicle
- **THEN** the name is above the vehicle

#### Scenario: Two players in one place

- **WHEN** two players stand in the same place
- **THEN** both names can be read, one above the other

#### Scenario: An admin changes a name

- **WHEN** an admin gives a player who is in the village another name
- **THEN** everybody sees the new name without reloading

#### Scenario: Playing without an account

- **WHEN** the game runs without a server
- **THEN** there is no name above the figure
