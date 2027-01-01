# mini-map Specification

## Purpose

Defines the small map that shows players where in the village they are.

## Requirements

### Requirement: Mini map shows the surroundings
While the player is outside, the game SHALL show a small map of the surroundings with streets, paths, water, woods, fields, the railway and buildings at the positions they have on the map, with north at the top.

#### Scenario: Look for a street
- **WHEN** a street runs near the player but outside the view
- **THEN** the mini map shows it in the direction in which it lies

### Requirement: Mini map shows the player
The mini map SHALL mark where the player is and SHALL move along, without showing anything beyond the edge of the map.

#### Scenario: Walk through the village
- **WHEN** the player walks on
- **THEN** the mini map moves along and the mark stays in the middle

#### Scenario: Walk to the edge of the map
- **WHEN** the player comes to the edge of the map
- **THEN** the mini map stops there and the mark moves towards its edge

### Requirement: Mini map opens a map of the village
A tap on the mini map SHALL open a map of the whole village that marks the player, names the street at a touched place and fits on the screen. The mini map SHALL show that it can be opened.

#### Scenario: Look at the whole village
- **WHEN** a player taps the mini map
- **THEN** the whole village is visible with a mark where the player is

#### Scenario: Find a street
- **WHEN** a player touches a street on the large map
- **THEN** its name is shown

#### Scenario: Go on playing
- **WHEN** a player closes the large map
- **THEN** the character stands where it stood before

### Requirement: Mini map covers no other display
The mini map SHALL NOT cover other displays, on desktops and on phones.

#### Scenario: Play on a phone
- **WHEN** a player holds a phone upright or sideways
- **THEN** the mini map, the place, the help and the credit are all fully visible, unless the player has hidden them

### Requirement: Maps show other players
The mini map and the map of the village SHALL mark the other players where they are, also while they move, and SHALL remove the mark of a player who leaves.

#### Scenario: Look for somebody
- **WHEN** a player opens the map of the village while another player walks
- **THEN** the mark of the other player moves along

### Requirement: Maps show the goal of an errand
While the player has an errand, both maps SHALL mark its goal. A goal outside the mini map SHALL appear at the edge in its direction.

#### Scenario: Goal far away
- **WHEN** a player accepts an errand whose goal is outside the mini map
- **THEN** an arrow at the edge of the mini map shows the direction

#### Scenario: Errand done
- **WHEN** the player hands over what they carry
- **THEN** the arrow disappears

### Requirement: Maps mark points of interest
Both maps SHALL mark the points of interest of the village with a sign for their kind, at a size that can be recognised on phones. The large map SHALL list them by name and SHALL name the one that is touched.

#### Scenario: See what there is
- **WHEN** a player opens the large map on a phone
- **THEN** signs show the shop, the fire station, the sports grounds, the bus stops and the other places

#### Scenario: Touch a sign
- **WHEN** a player touches the map close to a sign
- **THEN** the name of that place is shown and it is chosen

### Requirement: Maps show the way
While the player is led somewhere, both maps SHALL show the rest of the way as a line and mark its goal. A goal outside the mini map SHALL appear at the edge in its direction.

#### Scenario: Look at the way
- **WHEN** a player who is led somewhere opens the large map
- **THEN** a line leads from the player to the goal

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

### Requirement: Maps use large screens
On large screens the map of the village SHALL use the width of the screen and show a part of the village around the player, SHALL be movable to every other part, and SHALL be able to show the whole village at once. The mini map SHALL show more of the surroundings there than on phones.

#### Scenario: Open the map on a computer
- **WHEN** a player opens the map of the village on a large screen
- **THEN** it is wide and shows the surroundings of the player

#### Scenario: Move the map
- **WHEN** the player turns the wheel or drags the map
- **THEN** other parts of the village come into view and no place is chosen

#### Scenario: Look for a place in the list
- **WHEN** the player chooses a place from the list that is out of view
- **THEN** the map moves there

#### Scenario: See everything
- **WHEN** the player clicks "Ganzes Dorf"
- **THEN** the whole village is visible at once

### Requirement: Maps show boats
The maps SHALL be able to show the boats as a kind of their own in the filter.

#### Scenario: Show boats
- **WHEN** the player switches on "Boote" in the filter of the map
- **THEN** every boat has a sign on the maps

### Requirement: Maps show Uelzen

The mini map and the map of the village SHALL show Uelzen in the same style and with the same marks as Mühlhausen.

#### Scenario: Open the map in Uelzen

- **WHEN** a player in Uelzen opens the map of the village
- **THEN** it shows Uelzen and the mark of the player at the right place
