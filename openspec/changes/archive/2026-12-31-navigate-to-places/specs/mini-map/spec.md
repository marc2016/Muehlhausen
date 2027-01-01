## ADDED Requirements

### Requirement: Maps mark points of interest

Both maps SHALL mark the points of interest of the village with a sign for their kind, at a size that can be recognised on phones. The large map SHALL list them by name and SHALL name the one that is touched.

#### Scenario: See what there is

- **WHEN** a player opens the large map on a phone
- **THEN** signs show the shop, the fire station, the sports grounds, the bus stops and the other places

#### Scenario: Touch a sign

- **WHEN** a player touches the map close to a sign
- **THEN** the name of that place is shown and it is chosen

### Requirement: Maps show the way

While the player is led somewhere, both maps SHALL show the rest of the way as a line and mark its goal. A goal outside the mini map SHALL appear at the edge in its direction.

#### Scenario: Look at the way

- **WHEN** a player who is led somewhere opens the large map
- **THEN** a line leads from the player to the goal
