## ADDED Requirements

### Requirement: Skateboard and inline skates

The bag SHALL always hold a skateboard and inline skates. With one of them in hand, the button of the device SHALL let the player get on anywhere outside where there is room. After getting off, it SHALL be back in the bag and nothing SHALL stay on the map.

#### Scenario: Ride off

- **WHEN** a player with the skateboard in hand presses the button of the device
- **THEN** the character stands on it and rides like on any other skateboard

#### Scenario: Get off

- **WHEN** the player gets off or presses the key of the device again
- **THEN** the character brakes, stands on foot at that place and carries the skateboard under the arm

#### Scenario: Two players

- **WHEN** two players ride on their own inline skates
- **THEN** each sees the other on them, and nobody can take them away
