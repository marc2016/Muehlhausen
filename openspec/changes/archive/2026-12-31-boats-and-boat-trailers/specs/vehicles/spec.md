# Spec Delta

## ADDED Requirements

### Requirement: Boat trailers carry boats

The game SHALL have small and large boat trailers, at the lake and near the start of the game. A small one SHALL carry a pedal boat, a rowing boat or a rubber dinghy, a large one every boat. Cars that pull open trailers SHALL pull the small one. Only off-roaders, pickups and tractors SHALL pull the large one. The boat on a trailer SHALL be seen from all sides.

#### Scenario: Bring a boat to the lake

- **WHEN** the player drives off with a boat trailer that has a boat on it
- **THEN** the boat stays on the trailer until it is launched

#### Scenario: Too large

- **WHEN** a motorboat floats behind a small trailer
- **THEN** pulling it up is not offered
