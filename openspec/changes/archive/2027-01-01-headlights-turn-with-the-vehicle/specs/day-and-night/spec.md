## MODIFIED Requirements

### Requirement: Light in the dark

In the dark, street lamps and lit windows SHALL shine, vehicles that somebody drives SHALL have headlights that always point where the vehicle is seen to point, and the torches that players have switched on SHALL shine, those of the other players included. Without a torch the player SHALL still see the own figure.

#### Scenario: Walk across a field at night

- **WHEN** a player walks at night where there is no lamp and switches the torch on
- **THEN** the player sees the ground in front of the figure

#### Scenario: Drive at night

- **WHEN** a player drives a car at night
- **THEN** its headlights light the road ahead and turn with the car

#### Scenario: Turn on a slow device

- **WHEN** a car turns at night and its picture in the new direction is not drawn yet
- **THEN** its headlights wait and turn together with the car

#### Scenario: Noon

- **WHEN** it is noon
- **THEN** no lamp, torch or headlight shines
