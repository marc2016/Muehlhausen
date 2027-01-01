## ADDED Requirements

### Requirement: New vehicles do not stop the game

The game SHALL compute the pictures of vehicles in small steps, beginning before they come into view. While a new picture is not ready, a vehicle SHALL keep its last one, and one that has none yet SHALL appear a moment later.

#### Scenario: A model is seen for the first time

- **WHEN** the player rides through the village and a model of vehicle comes near that was not in view before
- **THEN** the game goes on meanwhile

#### Scenario: Somebody drives away

- **WHEN** a villager drives away with a parked car and the picture with a driver is not ready yet
- **THEN** the car moves with its last picture until the new one is there
