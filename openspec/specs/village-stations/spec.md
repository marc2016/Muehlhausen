# village-stations Specification

## Purpose

Defines who waits at the small stations of the villages and takes the trains there.

## Requirements

### Requirement: Villagers take the train
At the stations of Mühlhausen, Mühlhausen Nord and Uelzen villagers and guests SHALL wait on the platforms, get in when a regional train stands there, and get out of trains and walk on. They SHALL NOT appear or vanish in view other than at a train or through a door, and SHALL NOT cross the track to reach a platform. Late at night nobody SHALL wait there.

#### Scenario: The train comes
- **WHEN** a regional train stands at a platform where people wait
- **THEN** some get out first, and then those who wait walk to the doors and are gone with the train

#### Scenario: Too late
- **WHEN** somebody comes onto the platform just before the train leaves
- **THEN** they wait for the next one

#### Scenario: Night
- **WHEN** a player stands on a platform at two in the morning
- **THEN** nobody waits there
