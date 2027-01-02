## ADDED Requirements

### Requirement: A tunnel for pedestrians below the tracks at the shopping centre

North of the shopping centre of Unna the way below the tracks SHALL be a tunnel for pedestrians that is open at both ends. Whoever walks through it SHALL see themselves, the tiles and the lamps of the tunnel instead of the tracks above, and trains SHALL pass above.

#### Scenario: Walk below the tracks

- **WHEN** a player walks from the shopping centre north into the tunnel
- **THEN** the tracks above fade, the player is seen between tiled walls, and comes out on the northern side

### Requirement: Pictures from afar show railway bridges

A picture of the map that stands still, such as the map from above, SHALL show the decks of railway bridges and the lids of tunnels, so that no way seems to cross tracks where it passes below them.

#### Scenario: Look at the tunnel on the map from above

- **WHEN** the user looks at the tracks north of the shopping centre on the map from above
- **THEN** the tracks run across the way without a gap, and the mouth of the tunnel is seen south of them
