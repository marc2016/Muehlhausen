## ADDED Requirements

### Requirement: Uelzen belongs to the map

West of Mühlhausen the map SHALL show the district Uelzen with its streets, railway lines, waters, woods, fields and buildings at their real position. The streets SHALL lead there without a gap, and everything in Mühlhausen SHALL keep its place. Signs at the entrance SHALL bear the name Uelzen.

#### Scenario: Drive to Uelzen

- **WHEN** a player follows the Uelzener Dorfstraße from Mühlhausen to the west
- **THEN** they reach the middle of Uelzen, and the display names the street they are on

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before Uelzen was built
- **THEN** the character stands where it stood

### Requirement: Houses in Uelzen follow street photos

Houses along the Uelzener Dorfstraße and the Twiete that can be recognised on street photos SHALL have the walls, storeys and roof seen there. Where the newer aerial images differ, they SHALL count.

#### Scenario: Look at the old farmhouse

- **WHEN** a player comes to the Uelzener Dorfstraße near the Holtmanns Gasse
- **THEN** a half-timbered house with brick stands beside the street

### Requirement: A station stands in Uelzen

Beside the level crossing of the Twiete the map SHALL have the station Uelzen with a platform at each track, a building that bears its name, a square and a car park. It SHALL be a place on the maps to which one can navigate.

#### Scenario: Navigate to the station

- **WHEN** a player chooses "Bahnhof Uelzen" on the map
- **THEN** the way leads to its square
