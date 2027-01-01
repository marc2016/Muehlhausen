## ADDED Requirements

### Requirement: Players choose what the maps show

The large map SHALL have a filter that shows or hides the points of interest and each kind of vehicle, among them police, fire engines, ambulances, buses, cars and the post, on both maps. At first the points of interest SHALL be shown and no vehicles. The choice SHALL be kept in the browser.

#### Scenario: First look

- **WHEN** a player who has never used the filter opens the map
- **THEN** no vehicles are marked

#### Scenario: Look for the police

- **WHEN** a player switches on "Polizei"
- **THEN** both maps mark all police vehicles, and the marks move along with them

#### Scenario: Come back later

- **WHEN** a player reloads the game after switching on "Polizei"
- **THEN** the police vehicles are still marked

### Requirement: Vehicles on the map can be chosen

A tap on a vehicle on the large map SHALL choose it, and the choice SHALL stay with it while it moves. The player SHALL then be able to be led there, and an admin to jump there.

#### Scenario: Jump to the fire engine

- **WHEN** an admin taps the fire engine on the map and then "Springen"
- **THEN** the character stands beside the fire engine
