## ADDED Requirements

### Requirement: Figures are seen behind the glass

Whoever sits in a vehicle with windows SHALL be seen behind the glass as the figure on foot, with its face, hair, hat and clothes, in the window that shows it best from the direction of the vehicle. This SHALL go for the player, other players, villagers and a second person in the vehicle. At night a light in the cabin SHALL shine on them. In the open car the whole upper body SHALL be seen.

#### Scenario: Drive towards the viewer

- **WHEN** a player drives a car down the screen
- **THEN** both eyes of the character are seen behind the windscreen

#### Scenario: Drive away

- **WHEN** a player drives a car up the screen
- **THEN** the back of the head is seen in the rear window

#### Scenario: Two in a vehicle

- **WHEN** two players sit in a tractor that comes down the screen
- **THEN** both faces are seen side by side

#### Scenario: Drive at night

- **WHEN** a player drives a car in the dark
- **THEN** the character behind the glass is lit
