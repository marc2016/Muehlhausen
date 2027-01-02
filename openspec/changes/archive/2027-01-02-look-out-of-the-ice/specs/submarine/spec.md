# submarine

## MODIFIED Requirements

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
