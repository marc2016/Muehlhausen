## ADDED Requirements

### Requirement: Regional trains connect Mühlhausen and Uelzen

The regional trains of the main line SHALL stop at the stations Mühlhausen and Uelzen and SHALL take players along from one to the other. At the last station before such a train leaves the map, players SHALL get off by themselves.

#### Scenario: Ride to Uelzen

- **WHEN** a player gets into a train to Uelzen at the station Mühlhausen
- **THEN** the character stands on the platform in Uelzen once the train has stopped there

### Requirement: Trains run on the line to Hamm

Passenger and freight trains SHALL run in both directions on the line that passes Uelzen in the west. Where streets cross it there SHALL be gates, which close before a train comes.

#### Scenario: Wait at the crossing

- **WHEN** a train is about to cross a street on this line
- **THEN** both gates are down before it is there

## MODIFIED Requirements

### Requirement: Trains that leave the village take nobody along

At a regional train that leaves the map without another stop the game SHALL tell the player so, and when the next train that takes people along leaves.

#### Scenario: Wrong train

- **WHEN** a player wants to get into a regional train at the last station before it leaves the map
- **THEN** the character stays on the platform and the game names the time until the next train that takes them along
