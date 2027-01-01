# Spec Delta

## ADDED Requirements

### Requirement: Players see the vehicles of others

The game SHALL show another player who drives in the vehicle they took, with its direction and its trailer, and with that player's clothes where the driver can be seen. While somebody else drives a vehicle, a player SHALL NOT be able to get into it.

#### Scenario: Another player drives a tractor

- **WHEN** a player gets into a tractor with a trailer and drives away
- **THEN** the others see this tractor and its trailer drive the same way, and it is no longer at its first place

#### Scenario: Another player gets out

- **WHEN** the driver gets out or leaves the game
- **THEN** the vehicle stays where it stopped, and others can get in

#### Scenario: Both take the same vehicle

- **WHEN** two players get into the same vehicle at the same moment
- **THEN** both can drive on, and each sees the other on foot
