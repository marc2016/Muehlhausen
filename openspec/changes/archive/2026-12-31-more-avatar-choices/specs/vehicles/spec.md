## MODIFIED Requirements

### Requirement: Riders look like the figure on foot

On bicycles, skateboards, inline skates and in go-karts the character SHALL turn with the vehicle and SHALL have the proportions, the face and the flat colours of the figure on foot. Beard, glasses and marks in the face SHALL be seen as far as the helmet leaves them in view. This SHALL also go for other players and for the postman.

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
