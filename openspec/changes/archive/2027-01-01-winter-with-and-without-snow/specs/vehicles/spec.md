## MODIFIED Requirements

### Requirement: Sled for the slopes in winter

Every player SHALL have a sled in the bag. While snow lies in winter it SHALL slide down slopes by itself, faster where they are steeper, and SHALL come to rest on level ground. The player SHALL be able to steer, to brake and to push off slowly, but not to ride up a slope. Cleared streets SHALL brake it. Obstacles SHALL stop it without harm. Without snow nobody SHALL get on it.

#### Scenario: Slide down the hill

- **WHEN** the player gets on the sled in winter at the board of the Mühlhauser Berg, facing the valley
- **THEN** it slides down the hill faster than somebody sprints, and stands still some way after the slope ends

#### Scenario: Brake

- **WHEN** the player steers against the direction of travel or holds the brake
- **THEN** the sled stops, also on the slope

#### Scenario: Uphill

- **WHEN** the player tries to ride up the hill
- **THEN** the sled does not get up, and the player has to walk

#### Scenario: Summer

- **WHEN** the player uses the sled in summer, or in winter while no snow lies
- **THEN** a message says that there is no snow

#### Scenario: Winter ends

- **WHEN** the snow melts or the season changes while somebody sits on a sled
- **THEN** they stand beside it and it is back in the bag
