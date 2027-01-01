# snowballs Specification

## Purpose

Players form snowballs in winter and throw them at each other, at passers-by and at whatever stands around.

## Requirements

### Requirement: Form a snowball

While snow lies in winter a player on foot SHALL be able to form a snowball wherever snow lies within reach. Where no snow lies the game SHALL say so. A snowball that is formed SHALL stay in hand, also away from the snow, until it is thrown or put away.

#### Scenario: On a meadow

- **WHEN** a player stands on a snowy meadow and presses the button
- **THEN** the figure soon holds a snowball

#### Scenario: On the ice

- **WHEN** a player with the snowball chosen but not formed presses the button in the middle of the frozen lake
- **THEN** the game says that no snow lies there

### Requirement: Throw a snowball

The button SHALL throw the snowball in the direction in which the player walks or, standing still, looks. If somebody is about in that direction, it SHALL fly towards them. Thrown while sprinting it SHALL fly further. It SHALL fly over fences and water and SHALL burst on houses, trees, walls, hedges, vehicles, people and the ground.

#### Scenario: Against a house

- **WHEN** a player throws a snowball at the wall of a house nearby
- **THEN** it bursts there, and some snow sticks to the wall for a while

#### Scenario: Past somebody

- **WHEN** nobody stands in the direction of the throw
- **THEN** the snowball lands on the ground about twelve metres away

### Requirement: Hits

Snow SHALL stick to whoever was hit for a few seconds. A hit SHALL have no other consequences. A passer-by whom the player has hit SHALL say something and SHALL soon throw one back if the player is still near. Animals SHALL not be hit.

#### Scenario: A passer-by

- **WHEN** a player hits a passer-by and stays near
- **THEN** the passer-by says something and a snowball flies to where the player stands

#### Scenario: Dodge

- **WHEN** a player walks aside after a passer-by has thrown
- **THEN** the snowball misses them
