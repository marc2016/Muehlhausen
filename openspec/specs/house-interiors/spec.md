# house-interiors Specification

## Purpose

Defines which houses of the village players can enter, how they go in and out, and what they find inside.

## Requirements

### Requirement: Player goes in and out through the door
The player SHALL enter a house by walking into its front door, without a further key or button, and SHALL leave it by walking out of the door. Outside, the player SHALL stand in front of the same door again.

#### Scenario: Enter a house
- **WHEN** the player stands in front of a front door and walks towards it
- **THEN** the inside of the house appears and the player stands behind its door

#### Scenario: Leave a house
- **WHEN** the player inside walks out through the door
- **THEN** the village appears and the player stands in front of the door used to enter

#### Scenario: Walk past a door
- **WHEN** the player walks along the front of a house without turning to the door
- **THEN** the player stays outside

### Requirement: Homes are open, other buildings are closed
Every house with a visible front door SHALL be open to the player. The cow barn of the dairy farm and both station buildings SHALL be open, too. Garages, other barns, halls and other named public buildings SHALL stay closed.

#### Scenario: Walk against a garage
- **WHEN** the player walks against the gate of a garage
- **THEN** the character stops in front of it

#### Scenario: Visit the cows
- **WHEN** the player walks into the open gate of the cow barn
- **THEN** the inside of the barn appears, with the player in the alley between the cows

### Requirement: Interiors are made up
The inside of a house SHALL be invented and SHALL NOT show names or other details of the people who live there in reality.

#### Scenario: Look around in a home
- **WHEN** a player looks around in any house
- **THEN** nothing there names or describes real residents

### Requirement: Every home has its own rooms
A home SHALL have a kitchen, a bedroom and, when the house is large enough, further rooms, all furnished. Homes SHALL differ from each other, and a home SHALL look the same on every visit.

#### Scenario: Visit a house twice
- **WHEN** a player leaves a house and enters it again
- **THEN** rooms, furniture and colours are the same as before

#### Scenario: Walk through the rooms
- **WHEN** a player is in a house
- **THEN** walls and furniture stop the character, and every room can be reached from the door

### Requirement: The station hall shows the next trains
Inside a station building there SHALL be a waiting hall with a board that shows the next departures from this station and counts down to them, and a counter where the player is told the next train of the loop.

#### Scenario: Look at the board
- **WHEN** a player is in the hall
- **THEN** the board shows where the next trains go and in how many minutes and seconds they leave

#### Scenario: Ask at the counter
- **WHEN** the player presses the button at the counter
- **THEN** the game says when the next train of the loop leaves and where it stops next

### Requirement: Residents are at home
Every home SHALL have invented residents who are the same on every visit. Those who are not outside, at work or at school SHALL be inside when the player comes in. They SHALL use the rooms and greet the player with words that fit the time of day, the season, the weather or a special day.

#### Scenario: Visit in the evening
- **WHEN** the player enters a home in the evening
- **THEN** residents are there, for instance on the sofa, at the table or at the stove, and greet when the player comes close

#### Scenario: Visit at night
- **WHEN** the player enters a home at three in the morning
- **THEN** the residents sleep in their beds, the children in beds of their own

#### Scenario: Visit during working hours
- **WHEN** the player enters several homes on a weekday morning
- **THEN** many of the adults and nearly all children are away

#### Scenario: Pet the dog
- **WHEN** the player stands next to the dog of the house and presses the button
- **THEN** the dog is happy about it

#### Scenario: Visit at noon and in the evening
- **WHEN** the player visits a home at noon and again in the evening
- **THEN** the residents greet with other words, and nobody says good morning in the evening
