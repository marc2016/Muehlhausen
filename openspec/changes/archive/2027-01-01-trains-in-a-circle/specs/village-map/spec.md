# village-map

## ADDED Requirements

### Requirement: A large railway loop joins all stations

The line to Hamm SHALL be connected to the main line in the west of Uelzen and to the station Mühlhausen Nord in the north, so that two tracks lead in a closed loop by way of Mühlhausen, Uelzen and Mühlhausen Nord. No building SHALL stand in its way, and it SHALL stay within the map. The main line and the line to Hamm SHALL also lead out of the map.

#### Scenario: Look at the map

- **WHEN** the player opens the map of the village
- **THEN** the tracks are drawn as a closed loop around both villages

## MODIFIED Requirements

### Requirement: A second station stands in the north

Beside the Heerener Straße north of the village the map SHALL have the station Mühlhausen Nord with a platform at each of its two tracks, a building that bears its name, a square and a car park. Both platforms SHALL be reachable on foot. It SHALL be a place on the maps to which one can navigate.

#### Scenario: Walk to the station

- **WHEN** the player walks from the Heerener Straße to the station
- **THEN** they can step onto either platform
