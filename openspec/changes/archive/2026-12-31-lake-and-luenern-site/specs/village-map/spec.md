## ADDED Requirements

### Requirement: A lake lies south of the Werler Straße

The map SHALL have a lake about 600 metres across south of the Werler Straße, with an island, a beach, a path all around, a jetty and a slipway. A road SHALL lead to a car park and to the slipway with room to turn a car with a trailer. Places in the village SHALL keep their coordinates.

#### Scenario: Drive to the lake

- **WHEN** the player drives from the village along the Werler Straße and turns off to the lake
- **THEN** they reach the car park and can back down the slipway to the water

#### Scenario: Walk around the lake

- **WHEN** the player follows the path along the shore
- **THEN** it leads all the way around the lake

#### Scenario: Continue an older game

- **WHEN** the player opens a game that was saved before the map grew
- **THEN** the character stands where they left it

### Requirement: The lake freezes in winter

In winter the lake SHALL be covered with ice on which people can walk. Cars and other vehicles SHALL stay off it, and nobody can fish there.

#### Scenario: Step onto the ice

- **WHEN** it is winter and the player walks from the shore onto the lake
- **THEN** they walk on the ice

#### Scenario: Drive towards the ice

- **WHEN** it is winter and the player drives a car towards the lake
- **THEN** the car stops at the shore

#### Scenario: Summer

- **WHEN** it is not winter
- **THEN** the lake is open water that nobody can walk on

### Requirement: A building site keeps the place of Lünern free

In the north-east, where Lünern lies in reality, the map SHALL show a fenced building site with unfinished houses, cranes and a board that names Lünern. Cars SHALL NOT be able to enter it.

#### Scenario: Reach the building site

- **WHEN** the player follows the Lünerner Bahnhofstraße to the east
- **THEN** the street ends at the fence, beside a board that says that Lünern is being built here
