## ADDED Requirements

### Requirement: Vehicles look flat and turn softly

All vehicles SHALL be drawn in flat colours and hardly from above, as the people and houses are, and SHALL still be shown in 32 directions. This SHALL go for the vehicles of players, traffic, post, winter service and motorway. Trains SHALL be seen from above as their tracks are. A vehicle that points up or down the screen SHALL be drawn with its front where it is on the map, and what it pulls, carries or is pulled by SHALL be drawn close to it.

#### Scenario: Drive a curve

- **WHEN** a player drives a car from the right of the screen to its lower edge
- **THEN** the car turns in several steps, and its roof is hardly seen while it points to the side

#### Scenario: Drive up to a wall

- **WHEN** a player drives a lorry down the screen until something stops it
- **THEN** the lorry is seen right before it

#### Scenario: Leave a trailer

- **WHEN** a player unhitches a trailer that points up or down the screen
- **THEN** it glides to its place and does not jump

### Requirement: Vehicles are in the way where they are seen

A vehicle that stands around SHALL stop the player, on foot and at the wheel, only where its picture touches the ground.

#### Scenario: Walk past a parked lorry

- **WHEN** a lorry stands pointing down the screen and the player walks by above its picture
- **THEN** nothing invisible stops them

## MODIFIED Requirements

### Requirement: Riders look like the figure on foot

On bicycles, skateboards, inline skates and in go-karts the character SHALL be the flat figure on foot, turned with the vehicle, and SHALL have the proportions, the face and the flat colours of the figure on foot. Beard, glasses and marks in the face SHALL be seen as far as the helmet leaves them in view. This SHALL also go for other players and for the postman.

#### Scenario: Ride towards the viewer

- **WHEN** a player rides a bicycle down the screen
- **THEN** both eyes of the character are seen below the helmet

#### Scenario: Ride to the side

- **WHEN** a player rides a skateboard to the right
- **THEN** the character is seen from the side with one eye

#### Scenario: Ride away

- **WHEN** a player rides up the screen
- **THEN** the character shows its back and no face

#### Scenario: Ride with a beard

- **WHEN** a player whose avatar has a long beard rides towards the viewer or to the side
- **THEN** the beard is seen below the helmet, and from behind it is not
