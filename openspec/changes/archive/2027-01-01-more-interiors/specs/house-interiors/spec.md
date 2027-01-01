## ADDED Requirements

### Requirement: Houses have several storeys

A home SHALL have as many full storeys inside as it shows outside. Most homes SHALL have a cellar, and most homes with a pitched roof rooms below it. The player SHALL change the storey by walking into the stairs, without a key or a button, and the game SHALL name the storey reached.

#### Scenario: Go down to the cellar

- **WHEN** the player walks into the stairs that lead down
- **THEN** the cellar appears, the player stands beside its stairs, and the game says that this is the cellar

#### Scenario: Keep walking on arrival

- **WHEN** the player still holds the direction after changing the storey
- **THEN** the player stays on the storey reached

#### Scenario: Leave from upstairs

- **WHEN** the player is on an upper storey
- **THEN** the front door can be reached over the stairs

### Requirement: Residents use all storeys

Residents SHALL be on any storey of their home and SHALL take the stairs between them. Only those on the storey of the player SHALL be seen and greet.

#### Scenario: Look for the sleepers

- **WHEN** the player enters a home with an upper storey at three in the morning
- **THEN** the residents sleep in the rooms where their beds are, which can be upstairs

## MODIFIED Requirements

### Requirement: Homes are open, other buildings are closed

Every house with a visible front door SHALL be open to the player. Barns with a gate at the front, the cow barn of the dairy farm, both station buildings, the fire station and the Philipp-Nicolai-Haus SHALL be open, too. Garages, halls and other named public buildings SHALL stay closed.

#### Scenario: Walk against a garage

- **WHEN** the player walks against the gate of a garage
- **THEN** the character stops in front of it

#### Scenario: Visit the cows

- **WHEN** the player walks into the open gate of the cow barn
- **THEN** the inside of the barn appears, with the player in the alley between the cows

#### Scenario: Visit the fire station

- **WHEN** the player walks into the fire station
- **THEN** the inside appears with a fire engine and lockers, and the storey above can be reached

### Requirement: Every home has its own rooms

A home SHALL have a kitchen, a bedroom and, when the house is large enough, further rooms, all furnished. Homes with children SHALL have children's rooms. Rooms SHALL differ in furniture, colours and small details, also between homes, and a home SHALL look the same on every visit.

#### Scenario: Visit a house twice

- **WHEN** a player leaves a house and enters it again
- **THEN** rooms, furniture and colours are the same as before

#### Scenario: Walk through the rooms

- **WHEN** a player is in a house
- **THEN** walls and furniture stop the character, and every room can be reached from the door
