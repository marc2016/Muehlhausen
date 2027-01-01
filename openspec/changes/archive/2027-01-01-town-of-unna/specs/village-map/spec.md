# village-map Specification Delta

## MODIFIED Requirements

### Requirement: Ways out of the map are closed

Every street, track and path that leads out of the map, except the motorway, SHALL be closed near the rim by a building site, a police road block, a fallen tree or boards, and neither players nor vehicles SHALL get through on the way itself. Between Mühlhausen, Uelzen and Unna no street SHALL be closed.

#### Scenario: Drive towards Unna

- **WHEN** a player follows the Werler Straße to the west
- **THEN** the street leads on into the town without a building site

#### Scenario: Leave the village on another street

- **WHEN** a player follows any street to the rim of the map
- **THEN** something that closes it stands across the street

## ADDED Requirements

### Requirement: The town of Unna belongs to the map

West of Uelzen the map SHALL show the town of Unna from its old town to Uelzen with its streets, railway lines, waters, parks and buildings at their real position. Everything in Mühlhausen and Uelzen SHALL keep its place.

#### Scenario: Drive to the market place

- **WHEN** a player drives from Mühlhausen to the west
- **THEN** they reach the ring around the old town of Unna without a break, and the display names the street they are on

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before Unna was built
- **THEN** the character stands where it stood, and painted houses are still the same houses

### Requirement: The old town looks like a town

Streets for pedestrians and squares in the old town SHALL be paved. Houses there SHALL stand in rows along the street as town houses, some of them half-timbered, and not as halls or as village houses with a garden around them. At least 95 of 100 buildings of the map data with 30 square metres or more SHALL stand in the old town.

#### Scenario: Stand on the market place

- **WHEN** the player stands on the market place
- **THEN** they see paving, town houses around it, the fountain with the donkey and the tower of the Stadtkirche nearby

### Requirement: Known places of Unna are recognisable

Market place, Stadtkirche, station, town hall, police station, hospital, Lindenbrauerei, Kreishaus, Kurpark and ambulance station SHALL stand at their real position, SHALL look different from ordinary houses and SHALL be among the places that the navigation leads to.

#### Scenario: Navigate to the police station

- **WHEN** a player chooses the police station of Unna on the large map
- **THEN** the navigation leads there, and the building can be told by its look
