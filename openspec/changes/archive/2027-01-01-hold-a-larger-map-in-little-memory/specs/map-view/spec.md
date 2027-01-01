# map-view Specification Delta

## ADDED Requirements

### Requirement: The ground takes little memory

What the game keeps in memory to know the ground of the whole map SHALL take at most 20 MB for the game and the same again for each helper that paints. The way in which it is kept SHALL NOT change what is seen or where one can walk and drive.

#### Scenario: Start the game

- **WHEN** the map with Mühlhausen and Uelzen has been loaded
- **THEN** land, edges and pavements together take at most 20 MB in the game

#### Scenario: Same ground as before

- **WHEN** any place on the map is asked for its land, its edges or its pavement
- **THEN** the answer is the number that stands in the pictures of the map
