# submarine Specification

## Purpose

A submarine hidden in the lake, and the dive with it through the caves below.

## Requirements

### Requirement: A hidden submarine

Only the periscope of a submarine SHALL look out of the lake at the west side of the island. Players who swim or come by boat SHALL be able to let it come up and get in. It SHALL hide again when nobody is near. While the lake is frozen, the submarine SHALL look out of a small hole in the ice, and players who walk there SHALL be able to get in at once.

#### Scenario: Getting in

- **WHEN** a player beside the periscope presses "Auftauchen" and then "Einsteigen"
- **THEN** the submarine comes up with an open hatch, and the view changes to the dive

#### Scenario: Winter

- **WHEN** the lake is frozen, with or without snow
- **THEN** the tower of the submarine looks out of a small hole in the ice, and nobody walks over the hole

#### Scenario: Getting in from the ice

- **WHEN** a player walks over the ice to the hole and presses "Einsteigen"
- **THEN** the view changes to the dive below the ice

### Requirement: The dive

The dive SHALL be seen from the side, from so far away that the submarine takes up only a small part of the view. The submarine SHALL move in all directions through the water and not through rock. Its air SHALL get less below and be filled at the surface and where air comes out of the ground.

#### Scenario: No air left

- **WHEN** the air is used up
- **THEN** the submarine is back at the surface, and all finds are kept

#### Scenario: Getting out

- **WHEN** the player presses "Aussteigen" where the dive began
- **THEN** they are back at the island

#### Scenario: The view

- **WHEN** the dive is shown on a computer, a tablet or a phone
- **THEN** the view is several times as long as the submarine

### Requirement: Finds

Large finds SHALL be entered in a log when the submarine passes by, and small ones when its arm fetches them. Each SHALL pay Taler once and stay in the saved game. The log SHALL give a hint for each that is missing.

#### Scenario: Fetching

- **WHEN** a small find is near and the player presses "Greifen"
- **THEN** it is in the log, and the player gets Taler

### Requirement: Secrets

Secret chambers SHALL look like solid rock until the submarine is in them. Signs beside them SHALL be visible only while the lamp is off. A gate SHALL stay shut until the player has found its key.

#### Scenario: Looking for a chamber

- **WHEN** the player switches the lamp off near a secret chamber
- **THEN** a glowing sign shows where the rock can be passed

#### Scenario: The gate

- **WHEN** the submarine comes to the gate and the key is in the log
- **THEN** the gate opens
