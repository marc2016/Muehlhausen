## ADDED Requirements

### Requirement: Players ride the train of the loop

While the train of the loop stands at a station, a player on its platform SHALL be able to get in, SHALL then move along with the train, and SHALL be able to get off onto the platform at every stop. While the train moves nobody SHALL be able to get off.

#### Scenario: Ride to the other station

- **WHEN** a player gets in at the station Mühlhausen and gets off at the next stop
- **THEN** the character stands on the platform of the station Mühlhausen Nord

#### Scenario: On the way

- **WHEN** the train moves
- **THEN** the view follows it, the next stop has been announced, and there is no button to get off

#### Scenario: Load the game again

- **WHEN** a player reloads the page during the ride
- **THEN** the character stands on the platform where they got in

### Requirement: Trains that leave the village take nobody along

At a regional train of the main line the game SHALL tell the player that it leaves the village, and when the next train of the loop leaves.

#### Scenario: Wrong train

- **WHEN** a player wants to get into a train of the main line
- **THEN** the character stays on the platform and the game names the time until the next train of the loop

### Requirement: Riders are seen in the train

Other players SHALL NOT see the figure of somebody who rides the train, but SHALL see their name move along with it.

#### Scenario: A friend goes by

- **WHEN** a train with another player inside passes
- **THEN** their name is above the train and no figure stands on its roof
