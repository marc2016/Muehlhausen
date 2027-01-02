# village-map

## ADDED Requirements

### Requirement: The shopping centre of Unna looks like one

Beside the station of Unna the map SHALL show the shopping centre with several storeys: shops at the bottom, decks of a car park above them and cars on its roof. Where the drive ends in the north-west there SHALL be the way into the car park, and the round end in the east SHALL have the main entrance. In front of it there SHALL be paving instead of a meadow. No building SHALL get another number because of it.

#### Scenario: Come from the pedestrian area

- **WHEN** a player walks from the Bahnhofstraße to the eastern end of the centre
- **THEN** they stand on a paved square in front of the main entrance, which a sign names

#### Scenario: Drive up to the car park

- **WHEN** a player drives from the Kantstraße up the drive along the centre
- **THEN** the road is free as far as the gate of the car park, which a sign names

#### Scenario: Find it on the map

- **WHEN** a player looks for the shopping centre on the large map
- **THEN** it is among the places, and the way leads to its main entrance
