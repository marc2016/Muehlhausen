## MODIFIED Requirements

### Requirement: A bus takes the player to a stop

In a bus the map of the village SHALL open and show the way of its line and the stops ahead. The player SHALL choose one of these stops, or ride along without a goal. A tap on the map SHALL choose the stop of the line that is nearest to it. The map SHALL name the line and where the bus goes. At the chosen stop the player SHALL get out by themselves, and the bus SHALL go on. Otherwise they SHALL get out at the next stop after they have asked for it. The player SHALL be able to choose again at any time.

#### Scenario: Choose on the map

- **WHEN** a player has got into a bus with "Mitfahren" and taps a place on the map
- **THEN** the nearest stop of the line is marked and named, and "Hinfahren" makes the bus take them there

#### Scenario: Without a goal

- **WHEN** the player taps "Ohne Ziel" or closes the map
- **THEN** they ride along until they want to get out

#### Scenario: At the chosen stop

- **WHEN** the bus opens its doors at the stop that the player has chosen
- **THEN** the player stands beside the bus, and the bus drives on
